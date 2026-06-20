import { FormEvent } from 'react'
import { Network, Search, Server } from 'lucide-react'
import { database } from '../../wailsjs/go/models'
import { Translator } from '../i18n/translations'
import { ServerForm, ServiceForm } from '../types'
import { ServerCard } from './ServerCard'

type ServerListProps = {
  servers: database.Server[]
  totalServerCount: number
  searchQuery: string
  servicesByServer: Record<number, database.Service[]>
  activeServiceTunnels: Record<number, boolean>
  serviceStatus: Record<number, string>
  sshKeys: database.SSHKey[]
  serverKeysByServer: Record<number, database.SSHKey[]>
  installPasswordsByServer: Record<number, string>
  status: Record<number, string>
  getServiceForm: (serverId: number) => ServiceForm
  getServerEditForm: (server: database.Server) => ServerForm
  getServiceEditForm: (service: database.Service) => ServiceForm
  editingServers: Record<number, boolean>
  editingServices: Record<number, boolean>
  onAttachSSHKeyToServer: (server: database.Server, keyId: number) => void
  onCancelEditServer: (server: database.Server) => void
  onCancelEditService: (service: database.Service) => void
  onCreateService: (server: database.Server, event: FormEvent) => void
  onDelete: (server: database.Server) => void
  onDeleteService: (service: database.Service) => void
  onDetachSSHKeyFromServer: (server: database.Server, key: database.SSHKey) => void
  onEditServer: (server: database.Server) => void
  onEditService: (service: database.Service) => void
  onInstallPasswordChange: (serverId: number, value: string) => void
  onInstallPublicKey: (server: database.Server, key: database.SSHKey) => void
  onOpenFiles: (server: database.Server) => void
  onOpenService: (service: database.Service) => void
  onStartService: (service: database.Service) => void
  onStopService: (service: database.Service) => void
  onTestConnection: (server: database.Server) => void
  onServiceFieldChange: (serverId: number, name: keyof ServiceForm, value: string) => void
  onSearchChange: (value: string) => void
  onServerEditFieldChange: (serverId: number, name: keyof ServerForm, value: string) => void
  onServiceEditFieldChange: (serviceId: number, name: keyof ServiceForm, value: string) => void
  onSaveServer: (server: database.Server) => void
  onSaveService: (service: database.Service) => void
  t: Translator
}

export function ServerList({
  servers,
  totalServerCount,
  searchQuery,
  servicesByServer,
  activeServiceTunnels,
  serviceStatus,
  sshKeys,
  serverKeysByServer,
  installPasswordsByServer,
  status,
  getServiceForm,
  getServerEditForm,
  getServiceEditForm,
  editingServers,
  editingServices,
  onAttachSSHKeyToServer,
  onCancelEditServer,
  onCancelEditService,
  onCreateService,
  onDelete,
  onDeleteService,
  onDetachSSHKeyFromServer,
  onEditServer,
  onEditService,
  onInstallPasswordChange,
  onInstallPublicKey,
  onOpenFiles,
  onOpenService,
  onStartService,
  onStopService,
  onTestConnection,
  onServiceFieldChange,
  onSearchChange,
  onServerEditFieldChange,
  onServiceEditFieldChange,
  onSaveServer,
  onSaveService,
  t,
}: ServerListProps) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
            <Network size={19} strokeWidth={2.4} />
          </div>
          <div>
            <h2 className="text-base font-semibold">{t('servers.title')}</h2>
            <p className="text-sm text-stone-500">
              {servers.length} {t('servers.of')} {totalServerCount} {t('servers.savedHosts')}
            </p>
          </div>
        </div>
        <label className="relative block w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={16} />
          <input
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t('servers.search')}
            className="theme-focus-ring h-10 w-full rounded-md border border-stone-300 bg-white pl-9 pr-3 text-sm text-slate-950 outline-none transition placeholder:text-stone-400"
          />
        </label>
      </div>

      {servers.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-stone-100 text-stone-500">
            <Server size={22} />
          </div>
          <p className="mt-4 text-sm font-medium text-stone-700">{t('servers.empty')}</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {servers.map((server) => (
            <ServerCard
              key={server.id}
              server={server}
              services={servicesByServer[server.id] ?? []}
              activeServiceTunnels={activeServiceTunnels}
              serviceStatus={serviceStatus}
              sshKeys={sshKeys}
              serverKeys={serverKeysByServer[server.id] ?? []}
              installPassword={installPasswordsByServer[server.id] ?? ''}
              status={status[server.id]}
              serviceForm={getServiceForm(server.id)}
              serverEditForm={getServerEditForm(server)}
              getServiceEditForm={getServiceEditForm}
              isEditingServer={editingServers[server.id] ?? false}
              editingServices={editingServices}
              onAttachSSHKeyToServer={onAttachSSHKeyToServer}
              onCancelEditServer={onCancelEditServer}
              onCancelEditService={onCancelEditService}
              onCreateService={onCreateService}
              onDelete={onDelete}
              onDeleteService={onDeleteService}
              onDetachSSHKeyFromServer={onDetachSSHKeyFromServer}
              onEditServer={onEditServer}
              onEditService={onEditService}
              onInstallPasswordChange={onInstallPasswordChange}
              onInstallPublicKey={onInstallPublicKey}
              onOpenFiles={onOpenFiles}
              onOpenService={onOpenService}
              onStartService={onStartService}
              onStopService={onStopService}
              onTestConnection={onTestConnection}
              onServiceFieldChange={onServiceFieldChange}
              onServerEditFieldChange={onServerEditFieldChange}
              onServiceEditFieldChange={onServiceEditFieldChange}
              onSaveServer={onSaveServer}
              onSaveService={onSaveService}
              t={t}
            />
          ))}
        </div>
      )}
    </section>
  )
}
