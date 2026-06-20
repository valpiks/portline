import { FormEvent, useState } from 'react'
import {
  AttachSSHKeyToServer,
  CreateServer,
  DeleteServer,
  DetachSSHKeyFromServer,
  InstallPublicKeyOnServer,
  ListServerSSHKeys,
  ListServers,
  SetServerFavorite,
  TestServerConnection,
  UpdateServer,
} from '../../wailsjs/go/main/App'
import { database } from '../../wailsjs/go/models'
import { defaultServerForm } from './defaultForms'
import { ServerForm } from '../types'

type UseServersInput = {
  clearServerActiveTunnels: (serverId: number) => void
  clearServerServices: (serverId: number) => void
  loadServicesForServers: (servers: database.Server[]) => Promise<void>
  setError: (error: string) => void
}

export function useServers({
  clearServerActiveTunnels,
  clearServerServices,
  loadServicesForServers,
  setError,
}: UseServersInput) {
  const [servers, setServers] = useState<database.Server[]>([])
  const [serverKeysByServer, setServerKeysByServer] = useState<Record<number, database.SSHKey[]>>({})
  const [serverForm, setServerForm] = useState<ServerForm>(defaultServerForm)
  const [serverEditForms, setServerEditForms] = useState<Record<number, ServerForm>>({})
  const [editingServers, setEditingServers] = useState<Record<number, boolean>>({})
  const [installPasswordsByServer, setInstallPasswordsByServer] = useState<Record<number, string>>({})
  const [serverSearch, setServerSearch] = useState('')
  const [selectedServerId, setSelectedServerId] = useState<number | null>(null)
  const [status, setStatus] = useState<Record<number, string>>({})

  const loadServers = async () => {
    const result = (await ListServers()) ?? []
    setServers(result)
    await loadServicesForServers(result)

    const keyPairs = await Promise.all(
      result.map(async (server) => [server.id, ((await ListServerSSHKeys(server.id)) ?? [])] as const),
    )
    setServerKeysByServer(Object.fromEntries(keyPairs))
  }

  const loadServerKeys = async (serverId: number) => {
    const keys = (await ListServerSSHKeys(serverId)) ?? []
    setServerKeysByServer((prev) => ({
      ...prev,
      [serverId]: keys,
    }))
  }

  const setServerField = (name: keyof ServerForm, value: string) => {
    setServerForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const setServerEditField = (serverId: number, name: keyof ServerForm, value: string) => {
    setServerEditForms((prev) => ({
      ...prev,
      [serverId]: {
        ...(prev[serverId] ?? defaultServerForm),
        [name]: value,
      },
    }))
  }

  const getServerEditForm = (server: database.Server) =>
    serverEditForms[server.id] ?? {
      name: server.name,
      host: server.host,
      port: String(server.port),
      username: server.username,
    }

  const setServerStatus = (serverId: number, value: string) => {
    setStatus((prev) => ({
      ...prev,
      [serverId]: value,
    }))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    try {
      await CreateServer({
        ...serverForm,
        port: Number(serverForm.port),
      })
      setServerForm(defaultServerForm)
      await loadServers()
    } catch (err) {
      setError(String(err))
    }
  }

  const handleDelete = async (server: database.Server) => {
    setError('')

    try {
      await DeleteServer(server.id)
      setStatus((prev) => {
        const next = { ...prev }
        delete next[server.id]
        return next
      })
      clearServerServices(server.id)
      setServerKeysByServer((prev) => {
        const next = { ...prev }
        delete next[server.id]
        return next
      })
      setServerEditForms((prev) => {
        const next = { ...prev }
        delete next[server.id]
        return next
      })
      setEditingServers((prev) => {
        const next = { ...prev }
        delete next[server.id]
        return next
      })
      clearServerActiveTunnels(server.id)
      await loadServers()
    } catch (err) {
      setError(String(err))
    }
  }

  const handleEditServer = (server: database.Server) => {
    setServerEditForms((prev) => ({
      ...prev,
      [server.id]: {
        name: server.name,
        host: server.host,
        port: String(server.port),
        username: server.username,
      },
    }))
    setEditingServers((prev) => ({
      ...prev,
      [server.id]: true,
    }))
  }

  const handleCancelEditServer = (server: database.Server) => {
    setEditingServers((prev) => ({
      ...prev,
      [server.id]: false,
    }))
  }

  const handleSaveServer = async (server: database.Server) => {
    setError('')
    const form = getServerEditForm(server)

    try {
      await UpdateServer({
        id: server.id,
        name: form.name,
        host: form.host,
        port: Number(form.port),
        username: form.username,
      })
      setEditingServers((prev) => ({
        ...prev,
        [server.id]: false,
      }))
      await loadServers()
    } catch (err) {
      setError(String(err))
    }
  }

  const handleTestConnection = async (server: database.Server) => {
    setError('')
    setServerStatus(server.id, 'Checking SSH...')

    try {
      await TestServerConnection(server)
      setServerStatus(server.id, 'SSH connected')
    } catch (err) {
      setServerStatus(server.id, String(err))
    }
  }

  const handleAttachSSHKeyToServer = async (server: database.Server, keyId: number) => {
    setError('')

    try {
      await AttachSSHKeyToServer(server.id, keyId)
      await loadServerKeys(server.id)
    } catch (err) {
      setError(String(err))
    }
  }

  const handleDetachSSHKeyFromServer = async (server: database.Server, key: database.SSHKey) => {
    setError('')

    try {
      await DetachSSHKeyFromServer(server.id, key.id)
      await loadServerKeys(server.id)
    } catch (err) {
      setError(String(err))
    }
  }

  const handleInstallPublicKey = async (server: database.Server, key: database.SSHKey) => {
    setError('')
    setServerStatus(server.id, 'Installing public key...')

    try {
      await InstallPublicKeyOnServer({
        serverId: server.id,
        keyId: key.id,
        password: installPasswordsByServer[server.id] ?? '',
      })
      setInstallPasswordsByServer((prev) => ({
        ...prev,
        [server.id]: '',
      }))
      setServerStatus(server.id, 'Public key installed')
    } catch (err) {
      setServerStatus(server.id, String(err))
    }
  }

  const handleToggleServerFavorite = async (server: database.Server) => {
    setError('')

    try {
      await SetServerFavorite(server.id, !server.isFavorite)
      await loadServers()
    } catch (err) {
      setError(String(err))
    }
  }

  return {
    editingServers,
    getServerEditForm,
    handleAttachSSHKeyToServer,
    handleCancelEditServer,
    handleDelete,
    handleDetachSSHKeyFromServer,
    handleEditServer,
    handleInstallPublicKey,
    handleSaveServer,
    handleSubmit,
    handleTestConnection,
    handleToggleServerFavorite,
    installPasswordsByServer,
    loadServers,
    selectedServerId,
    serverForm,
    serverKeysByServer,
    serverSearch,
    servers,
    setInstallPasswordsByServer,
    setSelectedServerId,
    setServerEditField,
    setServerField,
    setServerSearch,
    status,
  }
}
