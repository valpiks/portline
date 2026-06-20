import { Search, Server as ServerIcon, Star } from "lucide-react";
import { FormEvent } from "react";
import { client, database, main } from "../../../wailsjs/go/models";
import { Language, Translator } from "../../i18n/translations";
import { ServerForm, ServiceForm } from "../../types";
import { AddServerPanel } from "../AddServerPanel";
import { EmptyState } from "../common/EmptyState";
import { DockerSourceFilter } from "../docker/DockerDiscoveryPanel";
import { PageHeader } from "../layout/PageHeader";
import { ServerCard } from "../ServerCard";

type ServersPageProps = {
	activeServiceTunnels: Record<number, boolean>;
	dockerCandidatesByServer: Record<number, client.DockerServiceCandidate[]>;
	dockerDiscoveryError: Record<number, string>;
	dockerDiscoveryLoading: Record<number, boolean>;
	dockerShowAdvancedByServer: Record<number, boolean>;
	dockerSourceFilterByServer: Record<number, DockerSourceFilter>;
	dockerUseSudoByServer: Record<number, boolean>;
	editingServers: Record<number, boolean>;
	editingServices: Record<number, boolean>;
	getServerEditForm: (server: database.Server) => ServerForm;
	getServiceEditForm: (service: database.Service) => ServiceForm;
	getServiceForm: (serverId: number) => ServiceForm;
	installPasswordsByServer: Record<number, string>;
	language: Language;
	localPortSuggestions: Record<number, number>;
	selectedDockerCandidateIdsByServer: Record<number, string[]>;
	selectedServerId: number | null;
	serverForm: ServerForm;
	serverKeysByServer: Record<number, database.SSHKey[]>;
	serverSearch: string;
	servers: database.Server[];
	servicesByServer: Record<number, database.Service[]>;
	serviceStatus: Record<number, string>;
	serviceHealthStatus: Record<number, main.ServiceHealthStatus>;
	sshKeys: database.SSHKey[];
	status: Record<number, string>;
	onAttachSSHKeyToServer: (server: database.Server, keyId: number) => void;
	onCancelEditServer: (server: database.Server) => void;
	onCancelEditService: (service: database.Service) => void;
	onCreateDockerServices: (server: database.Server) => void;
	onCreateService: (server: database.Server, event: FormEvent) => void;
	onCheckServiceHealth: (service: database.Service) => void;
	onDelete: (server: database.Server) => void;
	onDeleteService: (service: database.Service) => void;
	onDiscoverDockerServices: (server: database.Server) => void;
	onDetachSSHKeyFromServer: (server: database.Server, key: database.SSHKey) => void;
	onDockerCandidateFieldChange: (
		serverId: number,
		candidateId: string,
		field: "name" | "type" | "localPort" | "remoteHost" | "remotePort",
		value: string,
	) => void;
	onDockerShowAdvancedChange: (serverId: number, value: boolean) => void;
	onDockerSourceFilterChange: (serverId: number, value: DockerSourceFilter) => void;
	onDockerUseSudoChange: (serverId: number, value: boolean) => void;
	onEditServer: (server: database.Server) => void;
	onEditService: (service: database.Service) => void;
	onInstallPasswordChange: (serverId: number, value: string) => void;
	onInstallPublicKey: (server: database.Server, key: database.SSHKey) => void;
	onNavigateImport: () => void;
	onNavigateKeys: () => void;
	onOpenFiles: (server: database.Server) => void;
	onOpenTerminal: (server: database.Server) => void;
	onOpenService: (service: database.Service) => void;
	onSaveServer: (server: database.Server) => void;
	onSaveService: (service: database.Service) => void;
	onSearchChange: (value: string) => void;
	onSelectServer: (serverId: number) => void;
	onServerEditFieldChange: (serverId: number, name: keyof ServerForm, value: string) => void;
	onServerFieldChange: (name: keyof ServerForm, value: string) => void;
	onServiceEditFieldChange: (serviceId: number, name: keyof ServiceForm, value: string) => void;
	onServiceFieldChange: (serverId: number, name: keyof ServiceForm, value: string) => void;
	onStartService: (service: database.Service) => void;
	onStopService: (service: database.Service) => void;
	onSubmitServer: (event: FormEvent) => void;
	onTestConnection: (server: database.Server) => void;
	onToggleDockerCandidate: (serverId: number, candidateId: string) => void;
	onToggleServerFavorite: (server: database.Server) => void;
	onToggleServiceAutoStart: (service: database.Service) => void;
	onToggleServiceFavorite: (service: database.Service) => void;
	onUseSuggestedLocalPort: (service: database.Service) => void;
	t: Translator;
};

export function ServersPage({
	activeServiceTunnels,
	dockerCandidatesByServer,
	dockerDiscoveryError,
	dockerDiscoveryLoading,
	dockerShowAdvancedByServer,
	dockerSourceFilterByServer,
	dockerUseSudoByServer,
	editingServers,
	editingServices,
	getServerEditForm,
	getServiceEditForm,
	getServiceForm,
	installPasswordsByServer,
	language,
	localPortSuggestions,
	selectedDockerCandidateIdsByServer,
	selectedServerId,
	serverForm,
	serverKeysByServer,
	serverSearch,
	servers,
	servicesByServer,
	serviceStatus,
	serviceHealthStatus,
	sshKeys,
	status,
	onAttachSSHKeyToServer,
	onCancelEditServer,
	onCancelEditService,
	onCreateDockerServices,
	onCreateService,
	onCheckServiceHealth,
	onDelete,
	onDeleteService,
	onDiscoverDockerServices,
	onDetachSSHKeyFromServer,
	onDockerCandidateFieldChange,
	onDockerShowAdvancedChange,
	onDockerSourceFilterChange,
	onDockerUseSudoChange,
	onEditServer,
	onEditService,
	onInstallPasswordChange,
	onInstallPublicKey,
	onNavigateImport,
	onNavigateKeys,
	onOpenFiles,
	onOpenTerminal,
	onOpenService,
	onSaveServer,
	onSaveService,
	onSearchChange,
	onSelectServer,
	onServerEditFieldChange,
	onServerFieldChange,
	onServiceEditFieldChange,
	onServiceFieldChange,
	onStartService,
	onStopService,
	onSubmitServer,
	onTestConnection,
	onToggleDockerCandidate,
	onToggleServerFavorite,
	onToggleServiceAutoStart,
	onToggleServiceFavorite,
	onUseSuggestedLocalPort,
	t,
}: ServersPageProps) {
	const normalizedServerSearch = serverSearch.trim().toLowerCase();
	const visibleServers = normalizedServerSearch
		? servers.filter((server) =>
				[server.name, server.host, server.username, `${server.username}@${server.host}`]
					.join(" ")
					.toLowerCase()
					.includes(normalizedServerSearch),
			)
		: servers;
	const selectedServer = visibleServers.find((server) => server.id === selectedServerId) ?? visibleServers[0] ?? null;

	return (
		<div className="grid min-w-0 gap-5">
			<PageHeader
				title={language === "ru" ? "Сервера" : "Servers"}
				subtitle={
					language === "ru"
						? "Сохраненные SSH-хосты, проверка доступа, ключи и настройки сервисов."
						: "Saved SSH hosts, access checks, keys, and service settings."
				}
			/>
			<section className="grid min-w-0 gap-5 xl:grid-cols-[380px_minmax(0,1fr)] xl:items-start">
				<div className="grid gap-5">
					<AddServerPanel
						form={serverForm}
						onSubmit={onSubmitServer}
						onFieldChange={onServerFieldChange}
						t={t}
					/>

					<section className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
						<div className="border-b border-stone-200 bg-[var(--theme-panel-muted)] p-4">
							<div className="flex items-center justify-between gap-3">
								<div>
									<h2 className="text-base font-semibold text-stone-950">
										{language === "ru" ? "Список серверов" : "Server list"}
									</h2>
									<p className="text-sm text-stone-500">
										{visibleServers.length} {language === "ru" ? "из" : "of"} {servers.length}
									</p>
								</div>
							</div>
							<label className="relative mt-3 block">
								<Search
									className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
									size={16}
								/>
								<input
									value={serverSearch}
									onChange={(event) => onSearchChange(event.target.value)}
									placeholder={t("servers.search")}
									className="theme-focus-ring h-10 w-full rounded-md border border-stone-300 bg-white pl-9 pr-3 text-sm text-slate-950 outline-none transition placeholder:text-stone-400"
								/>
							</label>
						</div>

						<div className="grid max-h-[620px] gap-1 overflow-y-auto p-2">
							{visibleServers.length === 0 ? (
								<EmptyState
									compact
									icon={<ServerIcon size={22} />}
									title={language === "ru" ? "Серверов пока нет" : "No servers yet"}
									description={
										language === "ru"
											? "Добавьте первый SSH-сервер вручную или импортируйте существующий config."
											: "Add the first SSH server manually or import an existing config."
									}
									actions={[
										{
											label: language === "ru" ? "Импорт" : "Import",
											onClick: onNavigateImport,
											variant: "secondary",
										},
										{
											label: language === "ru" ? "SSH-ключи" : "SSH Keys",
											onClick: onNavigateKeys,
											variant: "secondary",
										},
									]}
								/>
							) : (
								visibleServers.map((server) => {
									const active = selectedServer?.id === server.id;
									return (
										<div
											key={server.id}
											className={`flex min-w-0 items-center gap-2 rounded-md px-3 py-3 transition ${
												active
													? "bg-[var(--theme-primary-soft)] text-[var(--theme-primary-hover)]"
													: "text-stone-700 hover:bg-[var(--theme-panel-muted)]"
											}`}
										>
											<button
												className="flex min-w-0 flex-1 items-center gap-2 text-left"
												type="button"
												onClick={() => onSelectServer(server.id)}
											>
												<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-stone-500">
													<ServerIcon size={16} />
												</span>
												<span className="min-w-0 flex-1">
													<span className="block truncate text-sm font-semibold">
														{server.name}
													</span>
													<span className="block truncate text-xs text-stone-500">
														{server.username}@{server.host}:{server.port}
													</span>
												</span>
											</button>
											<button
												className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition ${
													server.isFavorite
														? "border-amber-200 bg-amber-50 text-amber-700"
														: "border-stone-200 bg-white text-stone-400 hover:text-stone-700"
												}`}
												type="button"
												onClick={() => onToggleServerFavorite(server)}
												title={language === "ru" ? "Избранное" : "Favorite"}
											>
												<Star size={15} fill={server.isFavorite ? "currentColor" : "none"} />
											</button>
										</div>
									);
								})
							)}
						</div>
					</section>
				</div>

				{selectedServer ? (
					<ServerCard
						server={selectedServer}
						services={servicesByServer[selectedServer.id] ?? []}
						activeServiceTunnels={activeServiceTunnels}
						serviceStatus={serviceStatus}
						serviceHealthStatus={serviceHealthStatus}
						localPortSuggestions={localPortSuggestions}
						dockerCandidates={dockerCandidatesByServer[selectedServer.id] ?? []}
						selectedDockerCandidateIds={selectedDockerCandidateIdsByServer[selectedServer.id] ?? []}
						isDiscoveringDocker={dockerDiscoveryLoading[selectedServer.id] ?? false}
						dockerDiscoveryError={dockerDiscoveryError[selectedServer.id] ?? ""}
						dockerUseSudo={dockerUseSudoByServer[selectedServer.id] ?? false}
						dockerSourceFilter={dockerSourceFilterByServer[selectedServer.id] ?? "all"}
						dockerShowAdvanced={dockerShowAdvancedByServer[selectedServer.id] ?? false}
						sshKeys={sshKeys}
						serverKeys={serverKeysByServer[selectedServer.id] ?? []}
						installPassword={installPasswordsByServer[selectedServer.id] ?? ""}
						language={language}
						status={status[selectedServer.id]}
						serviceForm={getServiceForm(selectedServer.id)}
						serverEditForm={getServerEditForm(selectedServer)}
						getServiceEditForm={getServiceEditForm}
						isEditingServer={editingServers[selectedServer.id] ?? false}
						editingServices={editingServices}
						onOpenTerminal={onOpenTerminal}
						onAttachSSHKeyToServer={onAttachSSHKeyToServer}
						onCancelEditServer={onCancelEditServer}
						onCancelEditService={onCancelEditService}
						onCreateService={onCreateService}
						onCheckServiceHealth={onCheckServiceHealth}
						onCreateDockerServices={onCreateDockerServices}
						onDelete={onDelete}
						onDeleteService={onDeleteService}
						onDiscoverDockerServices={onDiscoverDockerServices}
						onDetachSSHKeyFromServer={onDetachSSHKeyFromServer}
						onDockerCandidateFieldChange={onDockerCandidateFieldChange}
						onDockerShowAdvancedChange={onDockerShowAdvancedChange}
						onDockerSourceFilterChange={onDockerSourceFilterChange}
						onDockerUseSudoChange={onDockerUseSudoChange}
						onEditServer={onEditServer}
						onEditService={onEditService}
						onOpenFiles={onOpenFiles}
						onOpenService={onOpenService}
						onStartService={onStartService}
						onStopService={onStopService}
						onUseSuggestedLocalPort={onUseSuggestedLocalPort}
						onInstallPasswordChange={onInstallPasswordChange}
						onInstallPublicKey={onInstallPublicKey}
						onTestConnection={onTestConnection}
						onToggleDockerCandidate={onToggleDockerCandidate}
						onToggleServiceAutoStart={onToggleServiceAutoStart}
						onToggleServiceFavorite={onToggleServiceFavorite}
						onServiceFieldChange={onServiceFieldChange}
						onServerEditFieldChange={onServerEditFieldChange}
						onServiceEditFieldChange={onServiceEditFieldChange}
						onSaveServer={onSaveServer}
						onSaveService={onSaveService}
						t={t}
					/>
				) : (
					<EmptyState
						icon={<ServerIcon size={22} />}
						title={language === "ru" ? "Выберите или добавьте сервер" : "Select or add a server"}
						description={
							language === "ru"
								? "После добавления сервера здесь появятся проверка SSH, ключи, сервисы, Docker discovery и быстрый переход к файлам."
								: "After adding a server, this area will show SSH checks, keys, services, Docker discovery, and file access."
						}
						actions={[
							{
								label: language === "ru" ? "Импортировать config" : "Import config",
								onClick: onNavigateImport,
								variant: "secondary",
							},
							{
								label: language === "ru" ? "Настроить ключи" : "Set up keys",
								onClick: onNavigateKeys,
								variant: "secondary",
							},
						]}
					/>
				)}
			</section>
		</div>
	);
}
