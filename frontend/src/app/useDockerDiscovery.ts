import { useState } from 'react'
import {
  CreateServiceFromDockerCandidate,
  DiscoverDockerServices,
} from '../../wailsjs/go/main/App'
import { client, database } from '../../wailsjs/go/models'
import {
  DockerSourceFilter,
  getDefaultSelectedDockerCandidateIds,
  uniqueDockerCandidates,
} from './dockerSelection'

type UseDockerDiscoveryInput = {
  loadServices: (serverId: number) => Promise<void>
  setError: (error: string) => void
}

export function useDockerDiscovery({ loadServices, setError }: UseDockerDiscoveryInput) {
  const [dockerCandidatesByServer, setDockerCandidatesByServer] = useState<Record<number, client.DockerServiceCandidate[]>>({})
  const [selectedDockerCandidateIdsByServer, setSelectedDockerCandidateIdsByServer] = useState<Record<number, string[]>>({})
  const [dockerDiscoveryLoading, setDockerDiscoveryLoading] = useState<Record<number, boolean>>({})
  const [dockerDiscoveryError, setDockerDiscoveryError] = useState<Record<number, string>>({})
  const [dockerUseSudoByServer, setDockerUseSudoByServer] = useState<Record<number, boolean>>({})
  const [dockerSourceFilterByServer, setDockerSourceFilterByServer] = useState<Record<number, DockerSourceFilter>>({})
  const [dockerShowAdvancedByServer, setDockerShowAdvancedByServer] = useState<Record<number, boolean>>({})

  const handleDiscoverDockerServices = async (server: database.Server) => {
    setError('')
    setDockerDiscoveryLoading((prev) => ({ ...prev, [server.id]: true }))
    setDockerDiscoveryError((prev) => ({ ...prev, [server.id]: '' }))

    try {
      const candidates = uniqueDockerCandidates(
        (await DiscoverDockerServices(server.id, client.DockerDiscoveryOptions.createFrom({
          useSudo: dockerUseSudoByServer[server.id] ?? false,
        }))) ?? [],
      )
      setDockerCandidatesByServer((prev) => ({ ...prev, [server.id]: candidates }))
      setSelectedDockerCandidateIdsByServer((prev) => ({
        ...prev,
        [server.id]: getDefaultSelectedDockerCandidateIds(candidates),
      }))
    } catch (err) {
      const message = String(err)
      setDockerDiscoveryError((prev) => ({ ...prev, [server.id]: message }))
      setError(message)
    } finally {
      setDockerDiscoveryLoading((prev) => ({ ...prev, [server.id]: false }))
    }
  }

  const handleToggleDockerCandidate = (serverId: number, candidateId: string) => {
    const candidate = (dockerCandidatesByServer[serverId] ?? []).find((item) => item.id === candidateId)
    if (candidate?.alreadyExists) {
      return
    }

    setSelectedDockerCandidateIdsByServer((prev) => {
      const current = prev[serverId] ?? []
      const next = current.includes(candidateId)
        ? current.filter((id) => id !== candidateId)
        : [...current, candidateId]

      return {
        ...prev,
        [serverId]: next,
      }
    })
  }

  const handleDockerCandidateFieldChange = (
    serverId: number,
    candidateId: string,
    field: 'name' | 'type' | 'localPort' | 'remoteHost' | 'remotePort',
    value: string,
  ) => {
    setDockerCandidatesByServer((prev) => ({
      ...prev,
      [serverId]: (prev[serverId] ?? []).map((candidate) => {
        if (candidate.id !== candidateId) {
          return candidate
        }

        if (field === 'localPort' || field === 'remotePort') {
          return client.DockerServiceCandidate.createFrom({
            ...candidate,
            [field]: Number(value),
          })
        }

        return client.DockerServiceCandidate.createFrom({
          ...candidate,
          [field]: value,
        })
      }),
    }))
  }

  const handleCreateDockerServices = async (server: database.Server) => {
    setError('')
    const selectedIds = selectedDockerCandidateIdsByServer[server.id] ?? []
    const candidates = uniqueDockerCandidates(
      (dockerCandidatesByServer[server.id] ?? []).filter((candidate) => selectedIds.includes(candidate.id) && !candidate.alreadyExists),
    )

    const hasAdvanced = candidates.some((candidate) => candidate.riskLevel === 'advanced')
    if (hasAdvanced && !window.confirm('Some selected services use container IP and may break after Docker recreate. Continue?')) {
      return
    }

    try {
      for (const candidate of candidates) {
        await CreateServiceFromDockerCandidate(server.id, candidate)
      }

      setDockerCandidatesByServer((prev) => ({ ...prev, [server.id]: [] }))
      setSelectedDockerCandidateIdsByServer((prev) => ({ ...prev, [server.id]: [] }))
      await loadServices(server.id)
    } catch (err) {
      setError(String(err))
    }
  }

  return {
    dockerCandidatesByServer,
    dockerDiscoveryError,
    dockerDiscoveryLoading,
    dockerShowAdvancedByServer,
    dockerSourceFilterByServer,
    dockerUseSudoByServer,
    handleCreateDockerServices,
    handleDiscoverDockerServices,
    handleDockerCandidateFieldChange,
    handleToggleDockerCandidate,
    selectedDockerCandidateIdsByServer,
    setDockerShowAdvancedByServer,
    setDockerSourceFilterByServer,
    setDockerUseSudoByServer,
  }
}
