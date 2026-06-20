import { type FormEvent, type ReactNode, useState } from 'react'
import { CheckCircle2, ChevronDown, Clipboard, Database, Edit3, ExternalLink, FolderOpen, Globe2, HardDrive, KeyRound, Link, MoreHorizontal, Play, Plus, RotateCw, Save, Server, ShieldCheck, Square, Star, Terminal, Trash2, Unlink, X } from 'lucide-react'
import { client, database, main } from '../../wailsjs/go/models'
import { DockerDiscoveryPanel, DockerSourceFilter } from './docker/DockerDiscoveryPanel'
import { serviceTypeLabels, serviceTypes } from './docker/dockerLabels'
import { Language, Translator } from '../i18n/translations'
import { ServerForm, ServiceForm } from '../types'
import { EmptyState } from './common/EmptyState'
import { getServiceConnectionString } from '../app/serviceConnectionStrings'
import { useExclusiveDropdown } from './common/useExclusiveDropdown'

type StatusTone = 'idle' | 'busy' | 'ok' | 'error'

type ServerCardProps = {
  server: database.Server
  services: database.Service[]
  activeServiceTunnels: Record<number, boolean>
  serviceStatus: Record<number, string>
  serviceHealthStatus?: Record<number, main.ServiceHealthStatus>
  localPortSuggestions?: Record<number, number>
  dockerCandidates?: client.DockerServiceCandidate[]
  selectedDockerCandidateIds?: string[]
  isDiscoveringDocker?: boolean
  dockerDiscoveryError?: string
  dockerUseSudo?: boolean
  dockerSourceFilter?: DockerSourceFilter
  dockerShowAdvanced?: boolean
  sshKeys: database.SSHKey[]
  serverKeys: database.SSHKey[]
  installPassword: string
  language?: Language
  status?: string
  serviceForm: ServiceForm
  serverEditForm: ServerForm
  getServiceEditForm: (service: database.Service) => ServiceForm
  isEditingServer: boolean
  editingServices: Record<number, boolean>
  onOpenTerminal?: (server: database.Server) => void
  onAttachSSHKeyToServer: (server: database.Server, keyId: number) => void
  onCancelEditServer: (server: database.Server) => void
  onCancelEditService: (service: database.Service) => void
  onCheckServiceHealth?: (service: database.Service) => void
  onCreateService: (server: database.Server, event: FormEvent) => void
  onCreateDockerServices?: (server: database.Server) => void
  onDelete: (server: database.Server) => void
  onDeleteService: (service: database.Service) => void
  onDiscoverDockerServices?: (server: database.Server) => void
  onDetachSSHKeyFromServer: (server: database.Server, key: database.SSHKey) => void
  onDockerCandidateFieldChange?: (
    serverId: number,
    candidateId: string,
    field: 'name' | 'type' | 'localPort' | 'remoteHost' | 'remotePort',
    value: string,
  ) => void
  onDockerShowAdvancedChange?: (serverId: number, value: boolean) => void
  onDockerSourceFilterChange?: (serverId: number, value: DockerSourceFilter) => void
  onDockerUseSudoChange?: (serverId: number, value: boolean) => void
  onEditServer: (server: database.Server) => void
  onEditService: (service: database.Service) => void
  onInstallPasswordChange: (serverId: number, value: string) => void
  onInstallPublicKey: (server: database.Server, key: database.SSHKey) => void
  onOpenFiles: (server: database.Server) => void
  onOpenService: (service: database.Service) => void
  onStartService: (service: database.Service) => void
  onStopService: (service: database.Service) => void
  onToggleServiceAutoStart?: (service: database.Service) => void
  onToggleServiceFavorite?: (service: database.Service) => void
  onUseSuggestedLocalPort?: (service: database.Service) => void
  onTestConnection: (server: database.Server) => void
  onToggleDockerCandidate?: (serverId: number, candidateId: string) => void
  onServiceFieldChange: (serverId: number, name: keyof ServiceForm, value: string) => void
  onServerEditFieldChange: (serverId: number, name: keyof ServerForm, value: string) => void
  onServiceEditFieldChange: (serviceId: number, name: keyof ServiceForm, value: string) => void
  onSaveServer: (server: database.Server) => void
  onSaveService: (service: database.Service) => void
  t: Translator
}

const inputClassName =
  'theme-focus-ring h-10 w-full rounded-md border border-stone-300 bg-white px-3 text-slate-950 outline-none transition'

const primaryButtonClassName =
  'theme-primary-button inline-flex h-9 min-w-0 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold whitespace-nowrap transition disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500'

const statusStyles: Record<StatusTone, string> = {
  idle: 'border-stone-200 bg-stone-50 text-stone-500',
  busy: 'border-amber-200 bg-amber-50 text-amber-800',
  ok: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error: 'border-red-200 bg-red-50 text-red-700',
}

const getServiceIcon = (type: string) => {
  if (type === 'http' || type === 's3') {
    return <Globe2 size={15} />
  }

  if (type === 'postgres' || type === 'mysql') {
    return <Database size={15} />
  }

  return <HardDrive size={15} />
}

const serviceTemplates = [
  { type: 'http', name: 'HTTP app', localPort: '18080', remoteHost: '127.0.0.1', remotePort: '80' },
  { type: 'postgres', name: 'PostgreSQL', localPort: '15432', remoteHost: '127.0.0.1', remotePort: '5432' },
  { type: 'mysql', name: 'MySQL', localPort: '13306', remoteHost: '127.0.0.1', remotePort: '3306' },
  { type: 'redis', name: 'Redis', localPort: '16379', remoteHost: '127.0.0.1', remotePort: '6379' },
  { type: 'mongodb', name: 'MongoDB', localPort: '27017', remoteHost: '127.0.0.1', remotePort: '27017' },
  { type: 's3', name: 'MinIO / S3', localPort: '19000', remoteHost: '127.0.0.1', remotePort: '9000' },
  { type: 'tcp', name: 'TCP service', localPort: '10000', remoteHost: '127.0.0.1', remotePort: '10000' },
]

const copyToClipboard = async (value: string) => {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(value)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
}

const getStoredSectionState = (serverId: number, section: string, fallback: boolean) => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback
  }

  const key = `portline.server.${serverId}.${section}.open`
  const value = window.localStorage.getItem(key)

  if (value === null) {
    return fallback
  }

  return value === 'true'
}

const setStoredSectionState = (serverId: number, section: string, value: boolean) => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }

  window.localStorage.setItem(`portline.server.${serverId}.${section}.open`, String(value))
}

const getStatusTone = (message = ''): StatusTone => {
  const normalized = message.toLowerCase()

  if (!message) {
    return 'idle'
  }

  if (normalized.includes('starting') || normalized.includes('checking') || normalized.includes('stopping') || normalized.includes('installing')) {
    return 'busy'
  }

  if (normalized.includes('connected') || normalized.includes('active') || normalized.includes('stopped') || normalized.includes('installed') || normalized.includes('reachable')) {
    return 'ok'
  }

  return 'error'
}

const isQuietServiceStatus = (message: string) => {
  const normalized = message.trim().toLowerCase()
  return normalized === 'stopped' || normalized === 'inactive' || normalized === 'остановлен' || normalized === 'неактивен'
}

const isBusyStatus = (message: string) => {
  const normalized = message.toLowerCase()
  return normalized.includes('starting') || normalized.includes('checking') || normalized.includes('stopping') || normalized.includes('installing') || normalized.includes('reconnecting')
}

const isErrorStatus = (message: string) => {
  const normalized = message.toLowerCase()
  if (!message || isBusyStatus(message)) {
    return false
  }

  return normalized.includes('error') ||
    normalized.includes('failed') ||
    normalized.includes('denied') ||
    normalized.includes('refused') ||
    normalized.includes('timeout') ||
    normalized.includes('unreachable') ||
    normalized.includes('not available') ||
    normalized.includes('not found') ||
    normalized.includes('unable') ||
    normalized.includes('cannot') ||
    normalized.includes('ssh dial')
}

export function ServerCard({
  server,
  services,
  activeServiceTunnels,
  serviceStatus,
  serviceHealthStatus = {},
  localPortSuggestions = {},
  dockerCandidates = [],
  selectedDockerCandidateIds = [],
  isDiscoveringDocker = false,
  dockerDiscoveryError = '',
  dockerUseSudo = false,
  dockerSourceFilter = 'all',
  dockerShowAdvanced = false,
  sshKeys,
  serverKeys,
  installPassword,
  language = 'en',
  status = '',
  serviceForm,
  serverEditForm,
  getServiceEditForm,
  isEditingServer,
  editingServices,
  onAttachSSHKeyToServer,
  onCancelEditServer,
  onCancelEditService,
  onCheckServiceHealth = () => undefined,
  onCreateService,
  onCreateDockerServices = () => undefined,
  onDelete,
  onDeleteService,
  onDiscoverDockerServices = () => undefined,
  onDetachSSHKeyFromServer,
  onDockerCandidateFieldChange = () => undefined,
  onDockerShowAdvancedChange = () => undefined,
  onDockerSourceFilterChange = () => undefined,
  onDockerUseSudoChange = () => undefined,
  onEditServer,
  onEditService,
  onInstallPasswordChange,
  onInstallPublicKey,
  onOpenFiles,
  onOpenTerminal,
  onOpenService,
  onStartService,
  onStopService,
  onToggleServiceAutoStart = () => undefined,
  onToggleServiceFavorite = () => undefined,
  onUseSuggestedLocalPort = () => undefined,
  onTestConnection,
  onToggleDockerCandidate = () => undefined,
  onServiceFieldChange,
  onServerEditFieldChange,
  onServiceEditFieldChange,
  onSaveServer,
  onSaveService,
  t,
}: ServerCardProps) {
  const tone = getStatusTone(status)
  const [selectedKeyId, setSelectedKeyId] = useState('')
  const [copiedServiceId, setCopiedServiceId] = useState<number | null>(null)
  const [sshKeysOpen, setSSHKeysOpen] = useState(() => getStoredSectionState(server.id, 'sshKeys', true))
  const [servicesOpen, setServicesOpen] = useState(() => getStoredSectionState(server.id, 'services', true))
  const attachedKeyIds = new Set(serverKeys.map((key) => key.id))
  const availableKeys = sshKeys.filter((key) => !attachedKeyIds.has(key.id))
  const toggleSSHKeysOpen = () => {
    setSSHKeysOpen((current) => {
      const next = !current
      setStoredSectionState(server.id, 'sshKeys', next)
      return next
    })
  }
  const toggleServicesOpen = () => {
    setServicesOpen((current) => {
      const next = !current
      setStoredSectionState(server.id, 'services', next)
      return next
    })
  }
  const applyServiceTemplate = (template: typeof serviceTemplates[number]) => {
    onServiceFieldChange(server.id, 'name', template.name)
    onServiceFieldChange(server.id, 'type', template.type)
    onServiceFieldChange(server.id, 'localPort', template.localPort)
    onServiceFieldChange(server.id, 'remoteHost', template.remoteHost)
    onServiceFieldChange(server.id, 'remotePort', template.remotePort)
  }

  return (
    <article className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="border-b border-stone-200 p-5">
        {isEditingServer ? (
          <div className="grid min-w-0 gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--theme-shell-bg)] text-[var(--theme-primary-soft)]">
                <Server size={20} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <h3 className="break-words text-base font-semibold text-stone-950">{t('serverCard.editServer')}</h3>
                <p className="mt-0.5 break-all text-xs font-medium text-stone-500">
                  {server.username}@{server.host}:{server.port}
                </p>
              </div>
            </div>

            <div className="grid min-w-0 gap-3 rounded-md border border-stone-200 bg-[#fbfaf7] p-4 md:grid-cols-2 xl:grid-cols-[minmax(160px,1fr)_minmax(180px,1fr)_100px_minmax(130px,0.8fr)]">
              <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                {t('addServer.name')}
                <input value={serverEditForm.name} onChange={(event) => onServerEditFieldChange(server.id, 'name', event.target.value)} className={inputClassName} />
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                {t('addServer.host')}
                <input value={serverEditForm.host} onChange={(event) => onServerEditFieldChange(server.id, 'host', event.target.value)} className={inputClassName} />
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                {t('addServer.port')}
                <input value={serverEditForm.port} onChange={(event) => onServerEditFieldChange(server.id, 'port', event.target.value)} className={inputClassName} />
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                {t('addServer.username')}
                <input value={serverEditForm.username} onChange={(event) => onServerEditFieldChange(server.id, 'username', event.target.value)} className={inputClassName} />
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                className={primaryButtonClassName}
                type="button"
                onClick={() => onSaveServer(server)}
              >
                <Save size={16} strokeWidth={2.4} />
                {t('common.save')}
              </button>
              <button
                className="inline-flex h-9 min-w-0 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
                type="button"
                onClick={() => onCancelEditServer(server)}
              >
                <X size={16} strokeWidth={2.4} />
                {t('common.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid min-w-0 gap-4 2xl:grid-cols-[minmax(0,1fr)_auto] 2xl:items-start">
            <div className="flex min-w-0 gap-4">
              <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[var(--theme-shell-bg)] text-[var(--theme-primary-soft)]">
                <Server size={21} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <h3 className="min-w-0 break-words text-base font-semibold text-stone-950">{server.name}</h3>
                  <span className="min-w-0 max-w-full break-all rounded-md border border-stone-200 bg-[#fbfaf7] px-2.5 py-1 text-xs font-medium text-stone-600">
                    {server.username}@{server.host}:{server.port}
                  </span>
                </div>
                <div className={`mt-3 inline-flex max-w-full items-start gap-2 rounded-md border px-2.5 py-1.5 text-sm ${statusStyles[tone]}`}>
                  {tone === 'ok' ? <CheckCircle2 size={15} /> : <ShieldCheck size={15} />}
                  <span className="min-w-0 whitespace-normal break-words">{status || t('serverCard.ready')}</span>
                </div>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 2xl:w-[520px] min-[1800px]:w-auto min-[1800px]:grid-cols-4">
              <button
                className={primaryButtonClassName}
                type="button"
                onClick={() => onOpenFiles(server)}
              >
                <FolderOpen size={16} strokeWidth={2.4} />
                Files
              </button>
              <button
                className="inline-flex h-9 min-w-0 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 whitespace-nowrap transition hover:bg-stone-100"
                type="button"
                onClick={() => onOpenTerminal?.(server)}
              >
                <Terminal size={16} strokeWidth={2.4} />
                Terminal
              </button>
              <button
                className="inline-flex h-9 min-w-0 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 whitespace-nowrap transition hover:bg-stone-100"
                type="button"
                onClick={() => onEditServer(server)}
              >
                <Edit3 size={16} strokeWidth={2.4} />
                {t('common.edit')}
              </button>
              <button
                className={primaryButtonClassName}
                type="button"
                onClick={() => onTestConnection(server)}
              >
                <ShieldCheck size={16} strokeWidth={2.4} />
                {t('serverCard.testSsh')}
              </button>
              <button
                className="inline-flex h-9 min-w-0 items-center justify-center gap-2 rounded-md border border-red-200 bg-white px-3 text-sm font-semibold text-red-700 whitespace-nowrap transition hover:bg-red-50"
                type="button"
                onClick={() => onDelete(server)}
              >
                <Trash2 size={16} strokeWidth={2.4} />
                {t('common.delete')}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-5 bg-[#f8f6f0] p-5">
        <section className="grid gap-3">
          <button
            className="flex flex-col gap-2 text-left sm:flex-row sm:items-center sm:justify-between"
            type="button"
            onClick={toggleSSHKeysOpen}
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
              <KeyRound size={14} />
              {t('serverCard.sshKeys')}
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-medium text-stone-500">
              {serverKeys.length} {t('serverCard.attachedKeys')}
              <ChevronDown className={`transition ${sshKeysOpen ? 'rotate-180' : ''}`} size={15} />
            </span>
          </button>

          {sshKeysOpen && <div className="grid gap-3 rounded-md border border-stone-200 bg-white p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('serverCard.attachSavedKey')}
              <select
                value={selectedKeyId}
                onChange={(event) => setSelectedKeyId(event.target.value)}
                className={inputClassName}
              >
                <option value="">{t('serverCard.selectKey')}</option>
                {availableKeys.map((key) => (
                  <option key={key.id} value={key.id}>
                    {key.name}
                  </option>
                ))}
              </select>
            </label>

            <button
              className="theme-primary-button inline-flex h-10 min-w-0 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500"
              type="button"
              disabled={!selectedKeyId}
              onClick={() => {
                onAttachSSHKeyToServer(server, Number(selectedKeyId))
                setSelectedKeyId('')
              }}
            >
              <Link size={16} strokeWidth={2.4} />
              {t('serverCard.attachKey')}
            </button>
          </div>}

          {sshKeysOpen && (serverKeys.length === 0 ? (
            <EmptyState
              compact
              icon={<KeyRound size={22} />}
              title={language === 'ru' ? 'Ключ не выбран в приложении' : 'No app key selected'}
              description={
                language === 'ru'
                  ? 'Можно выбрать сохраненный локальный ключ для этого сервера. Это не означает, что на самом сервере нет ключа.'
                  : 'You can select a saved local key for this server. This does not mean the remote server has no key installed.'
              }
            />
          ) : (
            <div className="grid max-h-[360px] gap-2 overflow-y-auto pr-1">
              {serverKeys.map((key) => (
                <div key={key.id} className="grid min-w-0 gap-3 rounded-md border border-stone-200 bg-white p-3">
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                    <div className="min-w-0">
                      <div className="break-words text-sm font-semibold text-stone-900">{key.name}</div>
                      <div className="mt-1 break-all text-xs font-medium text-stone-500">{key.privateKeyPath}</div>
                      {key.fingerprint && <div className="mt-1 break-all text-xs text-stone-400">{key.fingerprint}</div>}
                    </div>

                    <button
                      className="inline-flex h-9 min-w-0 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
                      type="button"
                      onClick={() => onDetachSSHKeyFromServer(server, key)}
                    >
                      <Unlink size={15} />
                      {t('serverCard.detach')}
                    </button>
                  </div>

                  <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                      {t('serverCard.oneTimePassword')}
                      <input
                        value={installPassword}
                        onChange={(event) => onInstallPasswordChange(server.id, event.target.value)}
                        placeholder={t('serverCard.oneTimePassword')}
                        type="password"
                        className={inputClassName}
                      />
                    </label>

                    <button
                      className="inline-flex h-10 min-w-0 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-400"
                      type="button"
                      disabled={!key.publicKeyPath || !installPassword}
                      onClick={() => onInstallPublicKey(server, key)}
                    >
                      <ShieldCheck size={16} />
                      {t('serverCard.installPublicKey')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </section>

        <section className="grid gap-3">
          <button
            className="flex flex-col gap-2 text-left sm:flex-row sm:items-center sm:justify-between"
            type="button"
            onClick={toggleServicesOpen}
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
              <HardDrive size={14} />
              {t('serverCard.services')}
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-medium text-stone-500">
              {services.length} {t('serverCard.savedServices')}
              <ChevronDown className={`transition ${servicesOpen ? 'rotate-180' : ''}`} size={15} />
            </span>
          </button>

          {servicesOpen && (services.length === 0 ? (
            <EmptyState
              compact
              icon={<HardDrive size={22} />}
              title={language === 'ru' ? 'Сервисов пока нет' : 'No services yet'}
              description={
                language === 'ru'
                  ? 'Добавьте HTTP, PostgreSQL, MySQL или TCP-сервис, чтобы запускать туннель одной кнопкой.'
                  : 'Add an HTTP, PostgreSQL, MySQL, or TCP service to start a tunnel with one button.'
              }
              actions={[
                {
                  label: language === 'ru' ? 'Найти Docker-сервисы' : 'Discover Docker services',
                  onClick: () => onDiscoverDockerServices(server),
                  variant: 'secondary',
                },
              ]}
            />
          ) : (
            <div className="grid gap-2">
              {services.map((service) => {
                const isActive = activeServiceTunnels[service.id] ?? false
                const canOpen = service.type === 'http' || service.type === 's3'
                const status = serviceStatus[service.id] ?? (isActive ? `${t('serverCard.active')} 127.0.0.1:${service.localPort}` : t('serverCard.inactive'))
                const health = serviceHealthStatus[service.id]
                const healthError = isActive ? health?.error ?? '' : ''
                const showStatus = status && status !== healthError && !isQuietServiceStatus(status)
                const statusIsError = isErrorStatus(status)
                const statusIsBusy = isBusyStatus(status)
                const suggestedLocalPort = localPortSuggestions[service.id]
                const connectionString = getServiceConnectionString(service)
                const isEditingService = editingServices[service.id] ?? false
                const editForm = getServiceEditForm(service)

                return (
                  <div
                    key={service.id}
                    className="grid min-w-0 gap-3 rounded-md border border-stone-200 bg-white p-3"
                  >
                    {isEditingService ? (
                      <>
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
                            {getServiceIcon(editForm.type)}
                          </div>
                          <div className="min-w-0">
                            <div className="break-words text-sm font-semibold text-stone-900">{t('serverCard.editService')}</div>
                            <div className="mt-0.5 break-all text-xs font-medium text-stone-500">{connectionString}</div>
                          </div>
                        </div>

                        <div className="grid min-w-0 gap-3 rounded-md border border-stone-200 bg-[#fbfaf7] p-3 md:grid-cols-2 2xl:grid-cols-[minmax(150px,1.1fr)_120px_120px_minmax(160px,1.1fr)_120px]">
                          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                            {t('addServer.name')}
                            <input value={editForm.name} onChange={(event) => onServiceEditFieldChange(service.id, 'name', event.target.value)} className={inputClassName} />
                          </label>
                          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                            {t('serverCard.type')}
                            <select value={editForm.type} onChange={(event) => onServiceEditFieldChange(service.id, 'type', event.target.value)} className={inputClassName}>
                              {serviceTypes.map((type) => (
                                <option key={type} value={type}>
                                  {serviceTypeLabels[type]}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                            {t('serverCard.localPort')}
                            <input value={editForm.localPort} onChange={(event) => onServiceEditFieldChange(service.id, 'localPort', event.target.value)} className={inputClassName} />
                          </label>
                          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                            {t('serverCard.remoteHost')}
                            <input value={editForm.remoteHost} onChange={(event) => onServiceEditFieldChange(service.id, 'remoteHost', event.target.value)} className={inputClassName} />
                          </label>
                          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
                            {t('serverCard.remotePort')}
                            <input value={editForm.remotePort} onChange={(event) => onServiceEditFieldChange(service.id, 'remotePort', event.target.value)} className={inputClassName} />
                          </label>
                        </div>

                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            className={primaryButtonClassName}
                            type="button"
                            onClick={() => onSaveService(service)}
                          >
                            <Save size={15} strokeWidth={2.4} />
                            {t('common.save')}
                          </button>
                          <button
                            className="inline-flex h-9 min-w-0 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
                            type="button"
                            onClick={() => onCancelEditService(service)}
                          >
                            <X size={15} strokeWidth={2.4} />
                            {t('common.cancel')}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
                            {getServiceIcon(service.type)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition ${
                                  service.isFavorite
                                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                                    : 'border-stone-200 bg-white text-stone-400 hover:text-stone-700'
                                }`}
                                type="button"
                                onClick={() => onToggleServiceFavorite(service)}
                                title={language === 'ru' ? 'Избранное' : 'Favorite'}
                              >
                                <Star size={14} fill={service.isFavorite ? 'currentColor' : 'none'} />
                              </button>
                              <h4 className="min-w-0 break-words text-sm font-semibold text-stone-900">{service.name}</h4>
                              <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-semibold text-stone-600">
                                {serviceTypeLabels[service.type] ?? service.type}
                              </span>
                              <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                                {isActive ? t('serverCard.active') : t('serverCard.inactive')}
                              </span>
                              {isActive && health && (
                                <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${health.reachable ? 'bg-sky-50 text-sky-700' : 'bg-red-50 text-red-700'}`}>
                                  {health.reachable ? (language === 'ru' ? 'Доступен' : 'Reachable') : (language === 'ru' ? 'Недоступен' : 'Failed')}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 break-all text-xs font-medium text-stone-500">
                              127.0.0.1:{service.localPort} {'->'} {service.remoteHost}:{service.remotePort}
                            </p>
                            <p className="mt-1 break-all text-xs font-semibold text-stone-600">{connectionString}</p>
                            {showStatus && (
                              <p className={`mt-2 max-w-full rounded-md border px-2 py-1.5 text-xs leading-5 ${
                                statusIsError
                                  ? 'border-red-200 bg-red-50 text-red-700'
                                  : statusIsBusy
                                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                                    : 'border-stone-200 bg-stone-50 text-stone-600'
                              }`}>
                                <span className="block whitespace-normal break-words">{status}</span>
                              </p>
                            )}
                            {healthError && (
                              <p className="mt-2 max-w-full rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-xs leading-5 text-red-700">
                                <span className="block whitespace-normal break-words">{healthError}</span>
                              </p>
                            )}
                            {suggestedLocalPort && !isActive && (
                              <button
                                className="mt-2 inline-flex h-8 items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                                type="button"
                                onClick={() => onUseSuggestedLocalPort(service)}
                              >
                                {language === 'ru' ? `Использовать порт ${suggestedLocalPort}` : `Use port ${suggestedLocalPort}`}
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap justify-end gap-2 border-t border-stone-100 pt-3">
                          <button
                            className={isActive
                              ? 'inline-flex h-9 min-w-0 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100'
                              : primaryButtonClassName}
                            type="button"
                            onClick={() => (isActive ? onStopService(service) : onStartService(service))}
                          >
                            {isActive ? <Square size={14} fill="currentColor" strokeWidth={2.4} /> : <Play size={15} fill="currentColor" strokeWidth={2.4} />}
                            {isActive ? t('serverCard.stop') : t('serverCard.start')}
                          </button>

                          <button
                            className="inline-flex h-9 w-9 min-w-0 items-center justify-center rounded-md border border-stone-300 bg-white text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-400"
                            type="button"
                            disabled={!isActive || !canOpen}
                            onClick={() => onOpenService(service)}
                            title={t('serverCard.open')}
                          >
                            <ExternalLink size={15} strokeWidth={2.4} />
                          </button>

                          <button
                            className="inline-flex h-9 w-9 min-w-0 items-center justify-center rounded-md border border-stone-300 bg-white text-stone-700 transition hover:bg-stone-100"
                            type="button"
                            onClick={() => {
                              copyToClipboard(connectionString)
                                .then(() => {
                                  setCopiedServiceId(service.id)
                                  window.setTimeout(() => setCopiedServiceId(null), 1400)
                                })
                                .catch(() => undefined)
                            }}
                            title={copiedServiceId === service.id ? t('common.copied') : t('common.copy')}
                          >
                            <Clipboard size={15} strokeWidth={2.4} />
                          </button>

                          <ServiceMoreMenu
                            active={service.autoStart}
                            autoLabel={language === 'ru' ? 'Авто' : 'Auto'}
                            checkDisabled={!isActive}
                            checkLabel={language === 'ru' ? 'Проверить' : 'Check'}
                            deleteLabel={t('common.delete')}
                            editLabel={t('common.edit')}
                            moreLabel={language === 'ru' ? 'Еще' : 'More'}
                            onCheck={() => onCheckServiceHealth(service)}
                            onDelete={() => onDeleteService(service)}
                            onEdit={() => onEditService(service)}
                            onToggleAuto={() => onToggleServiceAutoStart(service)}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          ))}

          {servicesOpen && (
            <DockerDiscoveryPanel
              server={server}
              candidates={dockerCandidates}
              selectedCandidateIds={selectedDockerCandidateIds}
              isDiscovering={isDiscoveringDocker}
              error={dockerDiscoveryError}
              useSudo={dockerUseSudo}
              sourceFilter={dockerSourceFilter}
              showAdvanced={dockerShowAdvanced}
              language={language}
              onCreateSelected={onCreateDockerServices}
              onDiscover={onDiscoverDockerServices}
              onFieldChange={onDockerCandidateFieldChange}
              onShowAdvancedChange={onDockerShowAdvancedChange}
              onSourceFilterChange={onDockerSourceFilterChange}
              onToggleCandidate={onToggleDockerCandidate}
              onUseSudoChange={onDockerUseSudoChange}
              t={t}
            />
          )}

          {servicesOpen && <form
            onSubmit={(event) => onCreateService(server, event)}
            className="grid min-w-0 gap-3 rounded-md border border-stone-200 bg-white p-4 md:grid-cols-2 2xl:grid-cols-[minmax(150px,1.2fr)_minmax(120px,0.8fr)_minmax(120px,0.75fr)_minmax(160px,1.2fr)_minmax(120px,0.75fr)] 2xl:items-end"
          >
            <div className="grid gap-2 md:col-span-2 2xl:col-span-5">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
                {language === 'ru' ? 'Шаблоны сервисов' : 'Service templates'}
              </div>
              <div className="flex min-w-0 gap-2 overflow-x-auto pb-1">
                {serviceTemplates.map((template) => (
                  <button
                    key={`${template.type}:${template.localPort}`}
                    className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
                    type="button"
                    onClick={() => applyServiceTemplate(template)}
                    title={`${template.remoteHost}:${template.remotePort} -> 127.0.0.1:${template.localPort}`}
                  >
                    {getServiceIcon(template.type)}
                    {serviceTypeLabels[template.type] ?? template.type}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('addServer.name')}
              <input
                value={serviceForm.name}
                onChange={(event) => onServiceFieldChange(server.id, 'name', event.target.value)}
                placeholder="Admin panel"
                className={inputClassName}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('serverCard.type')}
              <select
                value={serviceForm.type}
                onChange={(event) => onServiceFieldChange(server.id, 'type', event.target.value)}
                className={inputClassName}
              >
                {serviceTypes.map((type) => (
                  <option key={type} value={type}>
                    {serviceTypeLabels[type]}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('serverCard.localPort')}
              <input
                value={serviceForm.localPort}
                onChange={(event) => onServiceFieldChange(server.id, 'localPort', event.target.value)}
                placeholder="18080"
                className={inputClassName}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('serverCard.remoteHost')}
              <input
                value={serviceForm.remoteHost}
                onChange={(event) => onServiceFieldChange(server.id, 'remoteHost', event.target.value)}
                placeholder="127.0.0.1"
                className={inputClassName}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('serverCard.remotePort')}
              <input
                value={serviceForm.remotePort}
                onChange={(event) => onServiceFieldChange(server.id, 'remotePort', event.target.value)}
                placeholder="80"
                className={inputClassName}
              />
            </label>

            <div className="md:col-span-2 2xl:col-span-5">
              <button
                className="theme-primary-button inline-flex h-10 w-full items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition sm:w-auto"
                type="submit"
              >
                <Plus size={16} strokeWidth={2.4} />
                {t('serverCard.addService')}
              </button>
            </div>
          </form>}
        </section>
      </div>
    </article>
  )
}

function ServiceMoreMenu({
  active,
  autoLabel,
  checkDisabled,
  checkLabel,
  deleteLabel,
  editLabel,
  moreLabel,
  onCheck,
  onDelete,
  onEdit,
  onToggleAuto,
}: {
  active: boolean
  autoLabel: string
  checkDisabled: boolean
  checkLabel: string
  deleteLabel: string
  editLabel: string
  moreLabel: string
  onCheck: () => void
  onDelete: () => void
  onEdit: () => void
  onToggleAuto: () => void
}) {
  const menu = useExclusiveDropdown()

  const runAndClose = (action: () => void) => {
    menu.close()
    action()
  }

  return (
    <div ref={menu.ref} className="relative">
      <button
        className="inline-flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
        type="button"
        onClick={menu.toggle}
        aria-expanded={menu.open}
      >
        <MoreHorizontal size={16} />
        {moreLabel}
      </button>
      {menu.open && (
        <div className="absolute right-0 z-20 mt-2 grid w-44 gap-1 rounded-md border border-stone-200 bg-white p-1 shadow-lg">
          <ServiceMenuAction icon={<Edit3 size={14} />} label={editLabel} onClick={() => runAndClose(onEdit)} />
          <ServiceMenuAction
            active={active}
            icon={<RotateCw size={14} />}
            label={autoLabel}
            onClick={() => runAndClose(onToggleAuto)}
          />
          <ServiceMenuAction
            disabled={checkDisabled}
            icon={<ShieldCheck size={14} />}
            label={checkLabel}
            onClick={() => runAndClose(onCheck)}
          />
          <ServiceMenuAction
            danger
            icon={<Trash2 size={14} />}
            label={deleteLabel}
            onClick={() => runAndClose(onDelete)}
          />
        </div>
      )}
    </div>
  )
}

function ServiceMenuAction({
  active = false,
  danger = false,
  disabled = false,
  icon,
  label,
  onClick,
}: {
  active?: boolean
  danger?: boolean
  disabled?: boolean
  icon: ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-xs font-semibold transition disabled:cursor-not-allowed disabled:text-stone-400 ${
        danger
          ? 'text-red-700 hover:bg-red-50'
          : active
            ? 'bg-sky-50 text-sky-800 hover:bg-sky-100'
            : 'text-stone-700 hover:bg-stone-100'
      }`}
      type="button"
      disabled={disabled}
      onClick={() => {
        onClick()
      }}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  )
}
