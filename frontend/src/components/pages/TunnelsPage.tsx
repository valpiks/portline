import {
	ArrowUpDown,
	Clipboard,
	ExternalLink,
	MoreHorizontal,
	Play,
	RotateCw,
	Search,
	Square,
	Star,
} from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { database, main } from "../../../wailsjs/go/models";
import { getServiceConnectionString } from "../../app/serviceConnectionStrings";
import { Language } from "../../i18n/translations";
import { EmptyState } from "../common/EmptyState";
import { useExclusiveDropdown } from "../common/useExclusiveDropdown";
import { PageHeader } from "../layout/PageHeader";

type TunnelsPageProps = {
	activeServiceTunnels: Record<number, boolean>;
	language: Language;
	servers: database.Server[];
	servicesByServer: Record<number, database.Service[]>;
	serviceStatus: Record<number, string>;
	serviceHealthStatus: Record<number, main.ServiceHealthStatus>;
	serviceTunnelStatus: Record<number, main.ServiceTunnelRuntimeStatus>;
	localPortSuggestions?: Record<number, number>;
	onOpenServers?: () => void;
	onCheckServiceHealth?: (service: database.Service) => void;
	onOpenService: (service: database.Service) => void;
	onStartService: (service: database.Service) => void;
	onStopService: (service: database.Service) => void;
	onToggleServiceAutoStart?: (service: database.Service) => void;
	onToggleServiceFavorite?: (service: database.Service) => void;
	onUseSuggestedLocalPort?: (service: database.Service) => void;
};

const labels = {
	en: {
		title: "Tunnels",
		subtitle: "Start, stop, open, and copy saved SSH tunnel endpoints from one focused table.",
		emptyTitle: "No saved tunnels yet",
		empty: "Tunnels are created from services inside a server card. Add a server, then create an HTTP, database, or TCP service.",
		noMatchesTitle: "Nothing found",
		noMatches: "Try changing search, server, type, or status filters.",
		reset: "Reset filters",
		servers: "Servers",
		service: "Service",
		server: "Server",
		local: "Local",
		remote: "Remote",
		status: "Status",
		actions: "Actions",
		active: "Active",
		inactive: "Inactive",
		starting: "Starting",
		stopping: "Stopping",
		failedState: "Failed",
		reconnecting: "Reconnecting",
		start: "Start",
		stop: "Stop",
		open: "Open",
		copy: "Copy",
		more: "More",
		check: "Check",
		auto: "Auto",
		reachable: "Reachable",
		failed: "Failed",
		search: "Search tunnels",
		allServers: "All servers",
		allTypes: "All types",
		allStatuses: "All statuses",
		sort: "Sort",
		sortName: "Name",
		sortServer: "Server",
		sortStatus: "Status",
		sortType: "Type",
		ascending: "Ascending",
		descending: "Descending",
		usePort: "Use port",
		showDetails: "Show details",
		hideDetails: "Hide details",
	},
	ru: {
		title: "Туннели",
		subtitle: "Запуск, остановка, открытие и копирование сохраненных SSH-туннелей в одной таблице.",
		emptyTitle: "Сохраненных туннелей пока нет",
		empty: "Туннели создаются из сервисов внутри карточки сервера. Добавьте сервер, затем создайте HTTP, database или TCP-сервис.",
		noMatchesTitle: "Ничего не найдено",
		noMatches: "Попробуйте изменить поиск, сервер, тип или статус.",
		reset: "Сбросить фильтры",
		servers: "Сервера",
		service: "Сервис",
		server: "Сервер",
		local: "Локально",
		remote: "Удаленно",
		status: "Статус",
		actions: "Действия",
		active: "Активен",
		inactive: "Неактивен",
		starting: "Запускается",
		stopping: "Останавливается",
		failedState: "Ошибка",
		reconnecting: "Переподключение",
		start: "Запустить",
		stop: "Остановить",
		open: "Открыть",
		copy: "Копировать",
		more: "Еще",
		check: "Проверить",
		auto: "Авто",
		reachable: "Доступен",
		failed: "Ошибка",
		search: "Поиск туннелей",
		allServers: "Все сервера",
		allTypes: "Все типы",
		allStatuses: "Все статусы",
		sort: "Сортировка",
		sortName: "Название",
		sortServer: "Сервер",
		sortStatus: "Статус",
		sortType: "Тип",
		ascending: "По возрастанию",
		descending: "По убыванию",
		usePort: "Использовать порт",
		showDetails: "Показать детали",
		hideDetails: "Скрыть детали",
	},
};

const copyToClipboard = async (value: string) => {
	if (navigator.clipboard) {
		await navigator.clipboard.writeText(value);
	}
};

const isQuietServiceStatus = (message: string) => {
	const normalized = message.trim().toLowerCase();
	return (
		normalized === "stopped" ||
		normalized === "inactive" ||
		normalized === "остановлен" ||
		normalized === "неактивен"
	);
};

const isBusyStatus = (message: string) => {
	const normalized = message.toLowerCase();
	return (
		normalized.includes("starting") ||
		normalized.includes("checking") ||
		normalized.includes("stopping") ||
		normalized.includes("installing") ||
		normalized.includes("reconnecting")
	);
};

const isErrorStatus = (message: string) => {
	const normalized = message.toLowerCase();
	if (!message || isBusyStatus(message)) {
		return false;
	}

	return (
		normalized.includes("error") ||
		normalized.includes("failed") ||
		normalized.includes("denied") ||
		normalized.includes("refused") ||
		normalized.includes("timeout") ||
		normalized.includes("unreachable") ||
		normalized.includes("not available") ||
		normalized.includes("not found") ||
		normalized.includes("unable") ||
		normalized.includes("cannot") ||
		normalized.includes("ssh dial")
	);
};

export function TunnelsPage({
	activeServiceTunnels,
	language,
	servers,
	servicesByServer,
	serviceStatus,
	serviceHealthStatus,
	serviceTunnelStatus,
	localPortSuggestions = {},
	onOpenServers,
	onCheckServiceHealth = () => undefined,
	onOpenService,
	onStartService,
	onStopService,
	onToggleServiceAutoStart = () => undefined,
	onToggleServiceFavorite = () => undefined,
	onUseSuggestedLocalPort = () => undefined,
}: TunnelsPageProps) {
	const copy = labels[language];
	const [query, setQuery] = useState("");
	const [serverFilter, setServerFilter] = useState("all");
	const [typeFilter, setTypeFilter] = useState("all");
	const [statusFilter, setStatusFilter] = useState("all");
	const [sortBy, setSortBy] = useState<"name" | "server" | "status" | "type">("server");
	const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
	const [expandedErrors, setExpandedErrors] = useState<Record<string, boolean>>({});
	const rows = useMemo(
		() => servers.flatMap((server) => (servicesByServer[server.id] ?? []).map((service) => ({ server, service }))),
		[servers, servicesByServer],
	);
	const serviceTypes = useMemo(() => Array.from(new Set(rows.map(({ service }) => service.type))).sort(), [rows]);
	const normalizedQuery = query.trim().toLowerCase();
	const visibleRows = useMemo(() => {
		return rows
			.filter(({ server, service }) => {
				const active = activeServiceTunnels[service.id] ?? false;
				const haystack = [
					service.name,
					service.type,
					server.name,
					server.host,
					service.remoteHost,
					String(service.localPort),
					String(service.remotePort),
				]
					.join(" ")
					.toLowerCase();

				if (normalizedQuery && !haystack.includes(normalizedQuery)) return false;
				if (serverFilter !== "all" && String(server.id) !== serverFilter) return false;
				if (typeFilter !== "all" && service.type !== typeFilter) return false;
				if (statusFilter === "active" && !active) return false;
				if (statusFilter === "inactive" && active) return false;
				return true;
			})
			.sort((left, right) => {
				let result = 0;
				const favoriteResult = Number(right.service.isFavorite) - Number(left.service.isFavorite);

				if (favoriteResult !== 0) {
					return favoriteResult;
				}

				if (sortBy === "status") {
					const leftActive = activeServiceTunnels[left.service.id] ? 0 : 1;
					const rightActive = activeServiceTunnels[right.service.id] ? 0 : 1;
					if (leftActive !== rightActive) result = leftActive - rightActive;
				}
				if (!result && sortBy === "type") {
					result =
						left.service.type.localeCompare(right.service.type) ||
						left.service.name.localeCompare(right.service.name);
				}
				if (!result && sortBy === "name") {
					result = left.service.name.localeCompare(right.service.name);
				}
				if (!result) {
					result =
						left.server.name.localeCompare(right.server.name) ||
						left.service.name.localeCompare(right.service.name);
				}

				return sortDirection === "asc" ? result : -result;
			});
	}, [activeServiceTunnels, normalizedQuery, rows, serverFilter, sortBy, sortDirection, statusFilter, typeFilter]);
	const resetFilters = () => {
		setQuery("");
		setServerFilter("all");
		setTypeFilter("all");
		setStatusFilter("all");
	};

	return (
		<div className="grid min-w-0 gap-5">
			<PageHeader title={copy.title} subtitle={copy.subtitle} />

			<section className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
				{rows.length === 0 ? (
					<div className="p-5">
						<EmptyState
							icon={<ArrowUpDown size={22} />}
							title={copy.emptyTitle}
							description={copy.empty}
							actions={onOpenServers ? [{ label: copy.servers, onClick: onOpenServers }] : []}
						/>
					</div>
				) : (
					<>
						<div className="grid gap-3 border-b border-stone-200 bg-[#fbfaf7] p-4 lg:grid-cols-[minmax(220px,1fr)_180px_150px_150px_150px_auto] lg:items-center">
							<label className="relative block min-w-0">
								<Search
									className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
									size={16}
								/>
								<input
									value={query}
									onChange={(event) => setQuery(event.target.value)}
									placeholder={copy.search}
									className="theme-focus-ring h-10 w-full rounded-md border border-stone-300 bg-white pl-9 pr-3 text-sm text-slate-950 outline-none transition"
								/>
							</label>
							<select
								value={serverFilter}
								onChange={(event) => setServerFilter(event.target.value)}
								className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
							>
								<option value="all">{copy.allServers}</option>
								{servers.map((server) => (
									<option key={server.id} value={server.id}>
										{server.name}
									</option>
								))}
							</select>
							<select
								value={typeFilter}
								onChange={(event) => setTypeFilter(event.target.value)}
								className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
							>
								<option value="all">{copy.allTypes}</option>
								{serviceTypes.map((type) => (
									<option key={type} value={type}>
										{type}
									</option>
								))}
							</select>
							<select
								value={statusFilter}
								onChange={(event) => setStatusFilter(event.target.value)}
								className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
							>
								<option value="all">{copy.allStatuses}</option>
								<option value="active">{copy.active}</option>
								<option value="inactive">{copy.inactive}</option>
							</select>
							<select
								value={sortBy}
								onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
								className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
							>
								<option value="server">
									{copy.sort}: {copy.sortServer}
								</option>
								<option value="name">
									{copy.sort}: {copy.sortName}
								</option>
								<option value="status">
									{copy.sort}: {copy.sortStatus}
								</option>
								<option value="type">
									{copy.sort}: {copy.sortType}
								</option>
							</select>
							<button
								className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
								type="button"
								onClick={() => setSortDirection((current) => (current === "asc" ? "desc" : "asc"))}
								title={sortDirection === "asc" ? copy.ascending : copy.descending}
							>
								<ArrowUpDown size={15} />
								{sortDirection === "asc" ? "A-Z" : "Z-A"}
							</button>
						</div>
						{visibleRows.length === 0 ? (
							<div className="p-5">
								<EmptyState
									icon={<Search size={22} />}
									title={copy.noMatchesTitle}
									description={copy.noMatches}
									actions={[{ label: copy.reset, onClick: resetFilters, variant: "secondary" }]}
								/>
							</div>
						) : (
							<div className="overflow-x-auto">
								<table className="w-full min-w-[860px] text-left text-sm">
									<thead className="border-b border-stone-200 bg-[#fbfaf7] text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
										<tr>
											<th className="px-4 py-3">{copy.service}</th>
											<th className="px-4 py-3">{copy.server}</th>
											<th className="px-4 py-3">{copy.local}</th>
											<th className="px-4 py-3">{copy.remote}</th>
											<th className="px-4 py-3">{copy.status}</th>
											<th className="px-4 py-3 text-right">{copy.actions}</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-stone-100">
										{visibleRows.map(({ server, service }) => {
											const active = activeServiceTunnels[service.id] ?? false;
											const runtimeStatus = serviceTunnelStatus[service.id];
											const canOpen = service.type === "http" || service.type === "s3";
											const suggestedLocalPort = localPortSuggestions[service.id];
											const health = serviceHealthStatus[service.id];
											const statusMessage = serviceStatus[service.id] ?? "";
											const healthError = active ? (health?.error ?? "") : "";
											const showStatusMessage =
												statusMessage &&
												statusMessage !== healthError &&
												!isQuietServiceStatus(statusMessage);
											const state = runtimeStatus?.state ?? (active ? "running" : "stopped");
											const statusIsError = isErrorStatus(statusMessage) || state === "failed";
											const statusIsBusy =
												isBusyStatus(statusMessage) ||
												state === "starting" ||
												state === "reconnecting";
											const statusErrorKey = `status:${service.id}`;
											const healthErrorKey = `health:${service.id}`;
											const statusExpanded = expandedErrors[statusErrorKey] ?? false;
											const healthExpanded = expandedErrors[healthErrorKey] ?? false;
											const stateLabel =
												state === "starting"
													? copy.starting
													: state === "stopping"
														? copy.stopping
														: state === "failed"
															? copy.failedState
															: state === "reconnecting"
																? copy.reconnecting
																: active
																	? copy.active
																	: copy.inactive;
											const stateClassName =
												state === "failed"
													? "bg-red-50 text-red-700"
													: state === "reconnecting" || state === "starting"
														? "bg-amber-50 text-amber-800"
														: active
															? "bg-emerald-50 text-emerald-700"
															: "bg-stone-100 text-stone-500";
											return (
												<tr key={service.id} className="align-top">
													<td className="px-4 py-3">
														<div className="flex min-w-0 items-start gap-2">
															<button
																className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition ${
																	service.isFavorite
																		? "border-amber-200 bg-amber-50 text-amber-700"
																		: "border-stone-200 bg-white text-stone-400 hover:text-stone-700"
																}`}
																type="button"
																onClick={() => onToggleServiceFavorite(service)}
																title={language === "ru" ? "Избранное" : "Favorite"}
															>
																<Star
																	size={14}
																	fill={service.isFavorite ? "currentColor" : "none"}
																/>
															</button>
															<div className="min-w-0">
																<div className="break-words font-semibold text-stone-950">
																	{service.name}
																</div>
																<div className="mt-1 flex flex-wrap gap-1.5 text-xs text-stone-500">
																	<span>{service.type}</span>
																	{service.autoStart && (
																		<span className="rounded bg-sky-50 px-1.5 font-semibold text-sky-700">
																			auto
																		</span>
																	)}
																</div>
															</div>
														</div>
													</td>
													<td className="px-4 py-3 text-stone-700">{server.name}</td>
													<td className="px-4 py-3 font-medium text-stone-700">
														127.0.0.1:{service.localPort}
													</td>
													<td className="px-4 py-3 text-stone-600">
														{service.remoteHost}:{service.remotePort}
													</td>
													<td className="px-4 py-3">
														<span
															className={`rounded-md px-2 py-1 text-xs font-semibold ${stateClassName}`}
														>
															{stateLabel}
														</span>
														{active && health && (
															<span
																className={`ml-1 rounded-md px-2 py-1 text-xs font-semibold ${health.reachable ? "bg-sky-50 text-sky-700" : "bg-red-50 text-red-700"}`}
															>
																{health.reachable ? copy.reachable : copy.failed}
															</span>
														)}
														{showStatusMessage && (
															<div
																className={`mt-2 max-w-[320px] rounded-md border px-2 py-1.5 text-xs leading-5 ${
																	statusIsError
																		? "border-red-200 bg-red-50 text-red-700"
																		: statusIsBusy
																			? "border-amber-200 bg-amber-50 text-amber-800"
																			: "border-stone-200 bg-stone-50 text-stone-600"
																}`}
															>
																<span
																	className={`block whitespace-normal break-words ${statusIsError && !statusExpanded ? "max-h-10 overflow-hidden" : ""}`}
																>
																	{statusMessage}
																</span>
																{statusIsError && (
																	<button
																		className="mt-1 text-xs font-semibold text-red-800 underline-offset-2 hover:underline"
																		type="button"
																		onClick={() =>
																			setExpandedErrors((prev) => ({
																				...prev,
																				[statusErrorKey]: !statusExpanded,
																			}))
																		}
																	>
																		{statusExpanded
																			? copy.hideDetails
																			: copy.showDetails}
																	</button>
																)}
															</div>
														)}
														{healthError && (
															<div className="mt-2 max-w-[320px] rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-xs leading-5 text-red-700">
																<span
																	className={`block whitespace-normal break-words ${!healthExpanded ? "max-h-10 overflow-hidden" : ""}`}
																>
																	{healthError}
																</span>
																<button
																	className="mt-1 text-xs font-semibold text-red-800 underline-offset-2 hover:underline"
																	type="button"
																	onClick={() =>
																		setExpandedErrors((prev) => ({
																			...prev,
																			[healthErrorKey]: !healthExpanded,
																		}))
																	}
																>
																	{healthExpanded
																		? copy.hideDetails
																		: copy.showDetails}
																</button>
															</div>
														)}
														{suggestedLocalPort && !active && (
															<button
																className="mt-2 inline-flex h-7 items-center rounded-md border border-amber-200 bg-amber-50 px-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
																type="button"
																onClick={() => onUseSuggestedLocalPort(service)}
															>
																{copy.usePort} {suggestedLocalPort}
															</button>
														)}
													</td>
													<td className="px-4 py-3">
														<div className="flex justify-end gap-2">
															<button
																className={
																	active
																		? "inline-flex h-8 items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 text-xs font-semibold text-stone-700"
																		: "theme-primary-button inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-semibold"
																}
																type="button"
																onClick={() =>
																	active
																		? onStopService(service)
																		: onStartService(service)
																}
															>
																{active ? (
																	<Square size={12} fill="currentColor" />
																) : (
																	<Play size={13} fill="currentColor" />
																)}
																{active ? copy.stop : copy.start}
															</button>
															<TunnelMoreMenu
																active={service.autoStart}
																autoLabel={copy.auto}
																checkDisabled={!active}
																checkLabel={copy.check}
																copyLabel={copy.copy}
																moreLabel={copy.more}
																openDisabled={!active || !canOpen}
																openLabel={copy.open}
																onCheck={() => onCheckServiceHealth(service)}
																onCopy={() => copyToClipboard(getServiceConnectionString(service))}
																onOpen={() => onOpenService(service)}
																onToggleAuto={() => onToggleServiceAutoStart(service)}
															/>
														</div>
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
						)}
					</>
				)}
			</section>
		</div>
	);
}

function TunnelMoreMenu({
	active,
	autoLabel,
	checkDisabled,
	checkLabel,
	copyLabel,
	moreLabel,
	openDisabled,
	openLabel,
	onCheck,
	onCopy,
	onOpen,
	onToggleAuto,
}: {
	active: boolean;
	autoLabel: string;
	checkDisabled: boolean;
	checkLabel: string;
	copyLabel: string;
	moreLabel: string;
	openDisabled: boolean;
	openLabel: string;
	onCheck: () => void;
	onCopy: () => void;
	onOpen: () => void;
	onToggleAuto: () => void;
}) {
	const menu = useExclusiveDropdown();

	const runAndClose = (action: () => void) => {
		menu.close();
		action();
	};

	return (
		<div ref={menu.ref} className="relative">
			<button
				className="inline-flex h-8 cursor-pointer list-none items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
				type="button"
				onClick={menu.toggle}
				aria-expanded={menu.open}
			>
				<MoreHorizontal size={14} />
				{moreLabel}
			</button>
			{menu.open && (
				<div className="absolute right-0 z-20 mt-2 grid w-44 gap-1 rounded-md border border-stone-200 bg-white p-1 shadow-lg">
					<MenuAction
						disabled={openDisabled}
						icon={<ExternalLink size={13} />}
						label={openLabel}
						onClick={() => runAndClose(onOpen)}
					/>
					<MenuAction
						disabled={checkDisabled}
						icon={<RotateCw size={13} />}
						label={checkLabel}
						onClick={() => runAndClose(onCheck)}
					/>
					<MenuAction
						icon={<Clipboard size={13} />}
						label={copyLabel}
						onClick={() => runAndClose(onCopy)}
					/>
					<MenuAction
						icon={<RotateCw size={13} />}
						label={autoLabel}
						active={active}
						onClick={() => runAndClose(onToggleAuto)}
					/>
				</div>
			)}
		</div>
	);
}

function MenuAction({
	active = false,
	disabled = false,
	icon,
	label,
	onClick,
}: {
	active?: boolean;
	disabled?: boolean;
	icon: ReactNode;
	label: string;
	onClick: () => void;
}) {
	return (
		<button
			className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-xs font-semibold transition disabled:cursor-not-allowed disabled:text-stone-400 ${
				active ? "bg-sky-50 text-sky-800 hover:bg-sky-100" : "text-stone-700 hover:bg-stone-100"
			}`}
			type="button"
			disabled={disabled}
			onClick={() => {
				onClick();
			}}
		>
			{icon}
			<span className="truncate">{label}</span>
		</button>
	);
}
