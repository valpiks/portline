import { FormEvent, useEffect, useState } from 'react'
import {
  CheckLocalPort,
  CheckServiceHealth,
  CreateService,
  DeleteService,
  ListActiveServiceTunnels,
  ListServiceHealthStatuses,
  ListServiceTunnelStatuses,
  ListServices,
  OpenService,
  StartServiceTunnel,
  SetServiceAutoStart,
  SetServiceFavorite,
  StopServiceTunnel,
  UpdateService,
} from '../../wailsjs/go/main/App'
import { database, main } from '../../wailsjs/go/models'
import { defaultServiceForm } from './defaultForms'
import { ServiceForm } from '../types'

type UseServicesInput = {
  setError: (error: string) => void
}

const isTransientAgentError = (message: string) => {
  const normalized = message.toLowerCase()
  return normalized.includes('ssh-agent has no keys') ||
    normalized.includes('ssh_auth_sock is not set') ||
    normalized.includes('ssh-agent is not available')
}

export function useServices({ setError }: UseServicesInput) {
  const [servicesByServer, setServicesByServer] = useState<Record<number, database.Service[]>>({})
  const [serviceForms, setServiceForms] = useState<Record<number, ServiceForm>>({})
  const [serviceEditForms, setServiceEditForms] = useState<Record<number, ServiceForm>>({})
  const [editingServices, setEditingServices] = useState<Record<number, boolean>>({})
  const [activeServiceTunnels, setActiveServiceTunnels] = useState<Record<number, boolean>>({})
  const [serviceStatus, setServiceStatus] = useState<Record<number, string>>({})
  const [serviceTunnelStatus, setServiceTunnelStatus] = useState<Record<number, main.ServiceTunnelRuntimeStatus>>({})
  const [serviceHealthStatus, setServiceHealthStatus] = useState<Record<number, main.ServiceHealthStatus>>({})
  const [localPortSuggestions, setLocalPortSuggestions] = useState<Record<number, number>>({})

  const loadServices = async (serverId: number) => {
    const services = (await ListServices(serverId)) ?? []
    setServicesByServer((prev) => ({
      ...prev,
      [serverId]: services,
    }))
  }

  const loadServicesForServers = async (servers: database.Server[]) => {
    const servicePairs = await Promise.all(
      servers.map(async (server) => [server.id, ((await ListServices(server.id)) ?? [])] as const),
    )
    setServicesByServer(Object.fromEntries(servicePairs))
  }

  const formatRuntimeStatus = (status: main.ServiceTunnelRuntimeStatus) => {
    if (status.lastError) {
      return status.lastError
    }
    if (status.state === 'starting') return 'Starting...'
    if (status.state === 'running') return 'Running'
    if (status.state === 'stopping') return 'Stopping...'
    if (status.state === 'stopped') return 'Stopped'
    if (status.state === 'failed') return 'Failed'
    if (status.state === 'reconnecting') {
      return status.reconnectAttempts > 0 ? `Reconnecting (${status.reconnectAttempts})...` : 'Reconnecting...'
    }
    return status.state
  }

  const loadActiveServiceTunnels = async () => {
    const statuses = (await ListServiceTunnelStatuses()) ?? []
    const visibleStatuses = statuses.filter((status) => !(status.state === 'failed' && isTransientAgentError(status.lastError ?? '')))
    const hiddenServiceIds = statuses
      .filter((status) => status.state === 'failed' && isTransientAgentError(status.lastError ?? ''))
      .map((status) => status.serviceId)
    const nextRuntimeStatuses = Object.fromEntries(visibleStatuses.map((status) => [status.serviceId, status]))
    const nextActive = Object.fromEntries(
      visibleStatuses
        .filter((status) => status.state === 'starting' || status.state === 'running' || status.state === 'reconnecting')
        .map((status) => [status.serviceId, true]),
    )

    if (statuses.length === 0) {
      const tunnels = (await ListActiveServiceTunnels()) ?? []
      setActiveServiceTunnels(Object.fromEntries(tunnels.map((tunnel) => [tunnel.serviceId, true])))
      return
    }

    setServiceTunnelStatus(nextRuntimeStatuses)
    setActiveServiceTunnels(nextActive)
    setServiceStatus((prev) => {
      const next: Record<number, string> = {
        ...prev,
        ...Object.fromEntries(visibleStatuses.map((status) => [status.serviceId, formatRuntimeStatus(status)])),
      }
      hiddenServiceIds.forEach((serviceId) => {
        delete next[serviceId]
      })
      return next
    })
  }

  const loadServiceHealthStatuses = async () => {
    const statuses = (await ListServiceHealthStatuses()) ?? []
    setServiceHealthStatus(Object.fromEntries(statuses.map((status) => [status.serviceId, status])))
  }

  const setServiceField = (serverId: number, name: keyof ServiceForm, value: string) => {
    setServiceForms((prev) => ({
      ...prev,
      [serverId]: {
        ...(prev[serverId] ?? defaultServiceForm),
        [name]: value,
      },
    }))
  }

  const setServiceEditField = (serviceId: number, name: keyof ServiceForm, value: string) => {
    setServiceEditForms((prev) => ({
      ...prev,
      [serviceId]: {
        ...(prev[serviceId] ?? defaultServiceForm),
        [name]: value,
      },
    }))
  }

  const getServiceForm = (serverId: number) => serviceForms[serverId] ?? defaultServiceForm
  const getServiceEditForm = (service: database.Service) =>
    serviceEditForms[service.id] ?? {
      name: service.name,
      type: service.type,
      localPort: String(service.localPort),
      remoteHost: service.remoteHost,
      remotePort: String(service.remotePort),
    }

  const setServiceStatusValue = (serviceId: number, value: string) => {
    setServiceStatus((prev) => ({
      ...prev,
      [serviceId]: value,
    }))
  }

  const clearServerServices = (serverId: number) => {
    setServicesByServer((prev) => {
      const next = { ...prev }
      delete next[serverId]
      return next
    })
    setServiceForms((prev) => {
      const next = { ...prev }
      delete next[serverId]
      return next
    })
  }

  const clearServerActiveTunnels = (serverId: number) => {
    setActiveServiceTunnels((prev) => {
      const next = { ...prev }
      for (const service of servicesByServer[serverId] ?? []) {
        delete next[service.id]
      }
      return next
    })
  }

  const handleCreateService = async (server: database.Server, event: FormEvent) => {
    event.preventDefault()
    setError('')
    const form = getServiceForm(server.id)

    try {
      await CreateService({
        serverId: server.id,
        name: form.name,
        type: form.type,
        localPort: Number(form.localPort),
        remoteHost: form.remoteHost,
        remotePort: Number(form.remotePort),
      })
      setServiceForms((prev) => ({
        ...prev,
        [server.id]: defaultServiceForm,
      }))
      await loadServices(server.id)
    } catch (err) {
      setError(String(err))
    }
  }

  const handleDeleteService = async (service: database.Service) => {
    setError('')

    try {
      await DeleteService(service.id)
      setActiveServiceTunnels((prev) => ({
        ...prev,
        [service.id]: false,
      }))
      setServiceStatus((prev) => {
        const next = { ...prev }
        delete next[service.id]
        return next
      })
      setLocalPortSuggestions((prev) => {
        const next = { ...prev }
        delete next[service.id]
        return next
      })
      setServiceEditForms((prev) => {
        const next = { ...prev }
        delete next[service.id]
        return next
      })
      setEditingServices((prev) => {
        const next = { ...prev }
        delete next[service.id]
        return next
      })
      await loadServices(service.serverId)
    } catch (err) {
      setError(String(err))
    }
  }

  const handleEditService = (service: database.Service) => {
    setServiceEditForms((prev) => ({
      ...prev,
      [service.id]: {
        name: service.name,
        type: service.type,
        localPort: String(service.localPort),
        remoteHost: service.remoteHost,
        remotePort: String(service.remotePort),
      },
    }))
    setEditingServices((prev) => ({
      ...prev,
      [service.id]: true,
    }))
  }

  const handleCancelEditService = (service: database.Service) => {
    setEditingServices((prev) => ({
      ...prev,
      [service.id]: false,
    }))
  }

  const handleSaveService = async (service: database.Service) => {
    setError('')
    const form = getServiceEditForm(service)

    try {
      await UpdateService({
        id: service.id,
        name: form.name,
        type: form.type,
        localPort: Number(form.localPort),
        remoteHost: form.remoteHost,
        remotePort: Number(form.remotePort),
      })
      setActiveServiceTunnels((prev) => ({
        ...prev,
        [service.id]: false,
      }))
      setLocalPortSuggestions((prev) => {
        const next = { ...prev }
        delete next[service.id]
        return next
      })
      setEditingServices((prev) => ({
        ...prev,
        [service.id]: false,
      }))
      await loadServices(service.serverId)
    } catch (err) {
      setError(String(err))
    }
  }

  const handleStartService = async (service: database.Service) => {
    setError('')
    setServiceStatusValue(service.id, 'Checking local port...')

    try {
      const portCheck = await CheckLocalPort(service.localPort)
      if (!portCheck.available) {
        const suggestedPort = portCheck.suggestedPort
        if (suggestedPort) {
          setLocalPortSuggestions((prev) => ({
            ...prev,
            [service.id]: suggestedPort,
          }))
          setServiceStatusValue(service.id, `Local port ${service.localPort} is busy. Suggested port: ${suggestedPort}`)
          return
        }

        setLocalPortSuggestions((prev) => {
          const next = { ...prev }
          delete next[service.id]
          return next
        })
        setServiceStatusValue(service.id, `Local port ${service.localPort} is busy`)
        return
      }

      setLocalPortSuggestions((prev) => {
        const next = { ...prev }
        delete next[service.id]
        return next
      })
      setServiceStatusValue(service.id, 'Starting...')
      await StartServiceTunnel(service.id)
      await loadActiveServiceTunnels()
      window.setTimeout(() => loadServiceHealthStatuses().catch((err) => setError(String(err))), 700)
    } catch (err) {
      await loadActiveServiceTunnels().catch(() => undefined)
      const message = String(err)
      const suggestedPort = Number(message.match(/suggested port:\s*(\d+)/i)?.[1] ?? 0)
      if (suggestedPort > 0) {
        setLocalPortSuggestions((prev) => ({
          ...prev,
          [service.id]: suggestedPort,
        }))
      }
      setServiceStatusValue(service.id, message)
    }
  }

  const handleStopService = async (service: database.Service) => {
    setError('')
    setServiceStatusValue(service.id, 'Stopping...')

    try {
      await StopServiceTunnel(service.id)
      await loadActiveServiceTunnels()
      setServiceHealthStatus((prev) => {
        const next = { ...prev }
        delete next[service.id]
        return next
      })
      setServiceStatusValue(service.id, 'Stopped')
    } catch (err) {
      await loadActiveServiceTunnels().catch(() => undefined)
      setServiceStatusValue(service.id, String(err))
    }
  }

  const handleOpenService = async (service: database.Service) => {
    setError('')

    try {
      await OpenService(service.id)
    } catch (err) {
      setServiceStatusValue(service.id, String(err))
    }
  }

  const handleCheckServiceHealth = async (service: database.Service) => {
    setError('')
    setServiceStatusValue(service.id, 'Checking health...')

    try {
      const status = await CheckServiceHealth(service.id)
      setServiceHealthStatus((prev) => ({
        ...prev,
        [service.id]: status,
      }))
      setServiceStatusValue(service.id, status.reachable ? 'Service reachable' : status.error)
    } catch (err) {
      setServiceStatusValue(service.id, String(err))
    }
  }

  const handleUseSuggestedLocalPort = async (service: database.Service) => {
    const suggestedPort = localPortSuggestions[service.id]
    if (!suggestedPort) {
      return
    }

    setError('')
    setServiceStatusValue(service.id, `Updating local port to ${suggestedPort}...`)

    try {
      await UpdateService({
        id: service.id,
        name: service.name,
        type: service.type,
        localPort: suggestedPort,
        remoteHost: service.remoteHost,
        remotePort: service.remotePort,
      })
      setActiveServiceTunnels((prev) => ({
        ...prev,
        [service.id]: false,
      }))
      setLocalPortSuggestions((prev) => {
        const next = { ...prev }
        delete next[service.id]
        return next
      })
      setServiceStatusValue(service.id, `Local port updated to ${suggestedPort}`)
      await loadServices(service.serverId)
    } catch (err) {
      setServiceStatusValue(service.id, String(err))
    }
  }

  const handleToggleServiceFavorite = async (service: database.Service) => {
    setError('')

    try {
      await SetServiceFavorite(service.id, !service.isFavorite)
      await loadServices(service.serverId)
    } catch (err) {
      setError(String(err))
    }
  }

  const handleToggleServiceAutoStart = async (service: database.Service) => {
    setError('')

    try {
      await SetServiceAutoStart(service.id, !service.autoStart)
      await loadServices(service.serverId)
    } catch (err) {
      setError(String(err))
    }
  }

  useEffect(() => {
    const interval = window.setInterval(() => {
      loadActiveServiceTunnels().catch((err) => setError(String(err)))
    }, 3000)

    return () => window.clearInterval(interval)
  }, [])

  return {
    activeServiceTunnels,
    clearServerActiveTunnels,
    clearServerServices,
    editingServices,
    getServiceEditForm,
    getServiceForm,
    handleCancelEditService,
    handleCheckServiceHealth,
    handleCreateService,
    handleDeleteService,
    handleEditService,
    handleOpenService,
    handleSaveService,
    handleStartService,
    handleStopService,
    handleToggleServiceAutoStart,
    handleToggleServiceFavorite,
    handleUseSuggestedLocalPort,
    loadActiveServiceTunnels,
    loadServiceHealthStatuses,
    loadServices,
    loadServicesForServers,
    localPortSuggestions,
    serviceEditForms,
    serviceForms,
    serviceHealthStatus,
    serviceTunnelStatus,
    servicesByServer,
    serviceStatus,
    setServiceEditField,
    setServiceField,
    setServicesByServer,
  }
}
