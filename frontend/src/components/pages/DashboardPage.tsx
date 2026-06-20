import {
	Activity,
	AlertTriangle,
	ExternalLink,
	FolderOpen,
	Gauge,
	Network,
	Play,
	Server as ServerIcon,
	Star,
} from "lucide-react";
import { database, main } from "../../../wailsjs/go/models";
import { Language } from "../../i18n/translations";
import { AppPage } from "../layout/AppShell";
import { PageHeader } from "../layout/PageHeader";

type DashboardPageProps = {
	activeServiceTunnels: Record<number, boolean>;
	diagnosticsHistory: database.ConnectionHistoryEntry[];
	language: Language;
	servers: database.Server[];
	servicesByServer: Record<number, database.Service[]>;
	serviceHealthStatus: Record<number, main.ServiceHealthStatus>;
	onNavigate: (page: AppPage) => void;
	onOpenFiles: (server: database.Server) => void;
	onOpenService: (service: database.Service) => void;
	onStartService: (service: database.Service) => void;
};

const isTransientAgentFailure = (entry: database.ConnectionHistoryEntry) => {
	const message = entry.errorMessage.toLowerCase();
	return (
		entry.kind === "tunnel" &&
		(message.includes("ssh-agent has no keys") ||
			message.includes("ssh_auth_sock is not set") ||
			message.includes("ssh-agent is not available"))
	);
};

const historyEntryKey = (entry: database.ConnectionHistoryEntry) =>
	`${entry.kind}:${entry.serverId}:${entry.serviceId || 0}`;

const getCurrentFailures = (history: database.ConnectionHistoryEntry[]) => {
	const recovered = new Set<string>();
	const currentFailures: database.ConnectionHistoryEntry[] = [];

	for (const entry of history) {
		const key = historyEntryKey(entry);
		if (entry.success) {
			recovered.add(key);
			continue;
		}
		if (!recovered.has(key) && !isTransientAgentFailure(entry)) {
			currentFailures.push(entry);
		}
	}

	return currentFailures;
};

export function DashboardPage({
	activeServiceTunnels,
	diagnosticsHistory,
	language,
	servers,
	servicesByServer,
	serviceHealthStatus,
	onNavigate,
	onOpenFiles,
	onOpenService,
	onStartService,
}: DashboardPageProps) {
	const copy =
		language === "ru"
			? {
					title: "Обзор",
					subtitle: "Короткая сводка по серверам, туннелям и проблемам.",
					servers: "Сервера",
					services: "Сервисы",
					active: "Активные туннели",
					failed: "Проблемы",
					autostart: "Автозапуск",
					favorites: "Избранное",
					attention: "Требует внимания",
					noAttention: "Критичных событий нет.",
					quick: "Быстрые действия",
					open: "Открыть",
					files: "Файлы",
					start: "Запустить",
					diagnostics: "Диагностика",
					tunnels: "Туннели",
					noServersTitle: "Серверов пока нет",
					noServersDescription:
						"Добавьте первый SSH-сервер или импортируйте config, чтобы здесь появились туннели, избранное и диагностика.",
					addServer: "К серверам",
					importConfig: "Импорт config",
					noFavorites: "Избранного пока нет. Отметьте важные сервера или сервисы звездочкой.",
					noServices: "Сервисов пока нет. Создайте туннель в карточке сервера или найдите Docker-сервисы.",
				}
			: {
					title: "Dashboard",
					subtitle: "Quick overview of servers, tunnels, and issues.",
					servers: "Servers",
					services: "Services",
					active: "Active tunnels",
					failed: "Issues",
					autostart: "Autostart",
					favorites: "Favorites",
					attention: "Needs attention",
					noAttention: "No critical events.",
					quick: "Quick actions",
					open: "Open",
					files: "Files",
					start: "Start",
					diagnostics: "Diagnostics",
					tunnels: "Tunnels",
					noServersTitle: "No servers yet",
					noServersDescription:
						"Add the first SSH server or import a config to see tunnels, favorites, and diagnostics here.",
					addServer: "Go to servers",
					importConfig: "Import config",
					noFavorites: "No favorites yet. Star important servers or services.",
					noServices: "No services yet. Create a tunnel in a server card or discover Docker services.",
				};
	const serviceRows = servers.flatMap((server) =>
		(servicesByServer[server.id] ?? []).map((service) => ({ server, service })),
	);
	const activeRows = serviceRows.filter(({ service }) => activeServiceTunnels[service.id]);
	const failedHealthRows = serviceRows.filter(({ service }) => {
		const health = serviceHealthStatus[service.id];
		return activeServiceTunnels[service.id] && health && !health.reachable;
	});
	const favoriteServers = servers.filter((server) => server.isFavorite);
	const favoriteServices = serviceRows.filter(({ service }) => service.isFavorite);
	const autostartRows = serviceRows.filter(({ service }) => service.autoStart);
	const recentFailures = getCurrentFailures(diagnosticsHistory).slice(0, 4);

	const statCards = [
		{ label: copy.servers, value: servers.length, icon: <ServerIcon size={18} /> },
		{ label: copy.services, value: serviceRows.length, icon: <Network size={18} /> },
		{ label: copy.active, value: activeRows.length, icon: <Activity size={18} /> },
		{
			label: copy.failed,
			value: failedHealthRows.length + recentFailures.length,
			icon: <AlertTriangle size={18} />,
		},
		{ label: copy.autostart, value: autostartRows.length, icon: <Gauge size={18} /> },
	];
	const favoriteItems = [
		...favoriteServers.map((server) => ({ type: "server" as const, server })),
		...favoriteServices.map((row) => ({ type: "service" as const, ...row })),
	];

	return (
		<div className="grid min-w-0 gap-5">
			<PageHeader title={copy.title} subtitle={copy.subtitle} />

			{servers.length === 0 && (
				<section className="rounded-lg border border-dashed border-stone-300 bg-white p-6 shadow-sm">
					<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
						<div className="min-w-0">
							<h2 className="text-base font-semibold text-stone-950">{copy.noServersTitle}</h2>
							<p className="mt-1 max-w-2xl text-sm leading-6 text-stone-500">
								{copy.noServersDescription}
							</p>
						</div>
						<div className="flex flex-wrap gap-2">
							<button
								className="theme-primary-button inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-semibold"
								type="button"
								onClick={() => onNavigate("servers")}
							>
								<ServerIcon size={16} /> {copy.addServer}
							</button>
							<button
								className="inline-flex h-10 items-center gap-2 rounded-md border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-100"
								type="button"
								onClick={() => onNavigate("import")}
							>
								{copy.importConfig}
							</button>
						</div>
					</div>
				</section>
			)}

			<section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
				{statCards.map((card) => (
					<div key={card.label} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
						<div className="flex items-center justify-between gap-3">
							<div className="text-sm font-semibold text-stone-600">{card.label}</div>
							<div className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
								{card.icon}
							</div>
						</div>
						<div className="mt-3 text-2xl font-semibold text-stone-950">{card.value}</div>
					</div>
				))}
			</section>

			<section className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
				<div className="rounded-lg border border-stone-200 bg-white shadow-sm">
					<div className="border-b border-stone-200 bg-[var(--theme-panel-muted)] p-4">
						<h2 className="text-base font-semibold text-stone-950">{copy.attention}</h2>
					</div>
					<div className="grid gap-2 p-4">
						{failedHealthRows.length === 0 && recentFailures.length === 0 ? (
							<div className="rounded-md border border-dashed border-stone-300 bg-[#fbfaf7] px-4 py-6 text-sm leading-6 text-stone-500">
								{serviceRows.length === 0 ? copy.noServices : copy.noAttention}
							</div>
						) : (
							<>
								{failedHealthRows.slice(0, 4).map(({ server, service }) => (
									<div
										key={`health:${service.id}`}
										className="rounded-md border border-red-100 bg-red-50 px-3 py-2 text-sm"
									>
										<div className="font-semibold text-red-900">{service.name}</div>
										<div className="mt-1 break-words text-xs text-red-700">
											{server.name} · {serviceHealthStatus[service.id]?.error}
										</div>
									</div>
								))}
								{recentFailures.map((entry) => (
									<div
										key={`history:${entry.id}`}
										className="rounded-md border border-amber-100 bg-amber-50 px-3 py-2 text-sm"
									>
										<div className="font-semibold text-amber-900">
											{entry.serverName} · {entry.kind}
										</div>
										<div className="mt-1 break-words text-xs text-amber-700">
											{entry.errorMessage}
										</div>
									</div>
								))}
							</>
						)}
					</div>
				</div>

				<div className="rounded-lg border border-stone-200 bg-white shadow-sm">
					<div className="border-b border-stone-200 bg-[var(--theme-panel-muted)] p-4">
						<h2 className="text-base font-semibold text-stone-950">{copy.quick}</h2>
					</div>
					<div className="grid gap-2 p-4">
						<button
							className="inline-flex h-10 items-center gap-2 rounded-md border border-stone-300 px-3 text-sm font-semibold text-stone-700 hover:bg-stone-100"
							type="button"
							onClick={() => onNavigate("servers")}
						>
							<ServerIcon size={16} /> {copy.servers}
						</button>
						<button
							className="inline-flex h-10 items-center gap-2 rounded-md border border-stone-300 px-3 text-sm font-semibold text-stone-700 hover:bg-stone-100"
							type="button"
							onClick={() => onNavigate("tunnels")}
						>
							<Network size={16} /> {copy.tunnels}
						</button>
						<button
							className="inline-flex h-10 items-center gap-2 rounded-md border border-stone-300 px-3 text-sm font-semibold text-stone-700 hover:bg-stone-100"
							type="button"
							onClick={() => onNavigate("diagnostics")}
						>
							<Activity size={16} /> {copy.diagnostics}
						</button>
					</div>
				</div>
			</section>

			<section className="rounded-lg border border-stone-200 bg-white shadow-sm">
				<div className="border-b border-stone-200 bg-[var(--theme-panel-muted)] p-4">
					<h2 className="text-base font-semibold text-stone-950">{copy.favorites}</h2>
				</div>
				<div className="grid gap-3 p-4 lg:grid-cols-2">
					{favoriteItems.length === 0 ? (
						<div className="rounded-md border border-dashed border-stone-300 bg-[#fbfaf7] px-4 py-6 text-sm leading-6 text-stone-500 lg:col-span-2">
							{servers.length === 0 ? copy.noServersDescription : copy.noFavorites}
						</div>
					) : (
						favoriteItems.slice(0, 8).map((item) => (
							<div
								key={item.type === "server" ? `server:${item.server.id}` : `service:${item.service.id}`}
								className="grid gap-3 rounded-md border border-stone-200 bg-[#fbfaf7] p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
							>
								<div className="min-w-0">
									<div className="flex items-center gap-2">
										<Star size={14} fill="currentColor" className="text-amber-600" />
										<div className="truncate text-sm font-semibold text-stone-950">
											{item.type === "server" ? item.server.name : item.service.name}
										</div>
									</div>
									<div className="mt-1 truncate text-xs text-stone-500">
										{item.type === "server"
											? `${item.server.username}@${item.server.host}:${item.server.port}`
											: `${item.server.name} · 127.0.0.1:${item.service.localPort}`}
									</div>
								</div>
								<div className="flex flex-wrap gap-2">
									{item.type === "server" ? (
										<>
											<button
												className="inline-flex h-8 items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 text-xs font-semibold text-stone-700"
												type="button"
												onClick={() => onOpenFiles(item.server)}
											>
												<FolderOpen size={13} /> {copy.files}
											</button>
											<button
												className="inline-flex h-8 items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 text-xs font-semibold text-stone-700"
												type="button"
												onClick={() => onNavigate("servers")}
											>
												{copy.open}
											</button>
										</>
									) : (
										<>
											<button
												className="theme-primary-button inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-semibold"
												type="button"
												onClick={() => onStartService(item.service)}
											>
												<Play size={13} fill="currentColor" /> {copy.start}
											</button>
											{activeServiceTunnels[item.service.id] &&
												(item.service.type === "http" || item.service.type === "s3") && (
													<button
														className="inline-flex h-8 items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 text-xs font-semibold text-stone-700"
														type="button"
														onClick={() => onOpenService(item.service)}
													>
														<ExternalLink size={13} /> {copy.open}
													</button>
												)}
										</>
									)}
								</div>
							</div>
						))
					)}
				</div>
			</section>
		</div>
	);
}
