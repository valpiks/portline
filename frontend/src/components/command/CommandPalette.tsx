import {
	Activity,
	ArrowRight,
	CircleHelp,
	FolderOpen,
	Gauge,
	Import,
	KeyRound,
	Network,
	Play,
	Search,
	Server as ServerIcon,
	Settings,
	Square,
} from "lucide-react";
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { database } from "../../../wailsjs/go/models";
import { Language } from "../../i18n/translations";
import { AppPage } from "../layout/AppShell";

type CommandItem = {
	id: string;
	title: string;
	subtitle: string;
	group: string;
	icon: ReactNode;
	keywords: string;
	onRun: () => void;
};

type CommandPaletteProps = {
	activeServiceTunnels: Record<number, boolean>;
	language: Language;
	open: boolean;
	servers: database.Server[];
	servicesByServer: Record<number, database.Service[]>;
	onClose: () => void;
	onNavigate: (page: AppPage) => void;
	onOpenFiles: (server: database.Server) => void;
	onOpenService: (service: database.Service) => void;
	onSelectServer: (serverId: number) => void;
	onStartService: (service: database.Service) => void;
	onStopService: (service: database.Service) => void;
	onTestServer: (server: database.Server) => void;
};

const pageIcons: Record<AppPage, ReactNode> = {
	dashboard: <Gauge size={17} />,
	servers: <ServerIcon size={17} />,
	files: <FolderOpen size={17} />,
	tunnels: <Network size={17} />,
	keys: <KeyRound size={17} />,
	import: <Import size={17} />,
	help: <CircleHelp size={17} />,
	diagnostics: <Activity size={17} />,
	settings: <Settings size={17} />,
};

export function CommandPalette({
	activeServiceTunnels,
	language,
	open,
	servers,
	servicesByServer,
	onClose,
	onNavigate,
	onOpenFiles,
	onOpenService,
	onSelectServer,
	onStartService,
	onStopService,
	onTestServer,
}: CommandPaletteProps) {
	const [query, setQuery] = useState("");
	const [activeIndex, setActiveIndex] = useState(0);
	const inputRef = useRef<HTMLInputElement | null>(null);
	const copy =
		language === "ru"
			? {
					placeholder: "Поиск команд, серверов и туннелей",
					empty: "Ничего не найдено",
					pages: "Разделы",
					servers: "Сервера",
					services: "Туннели",
					open: "Открыть",
					openFiles: "Открыть файлы",
					test: "Проверить SSH",
					start: "Запустить туннель",
					stop: "Остановить туннель",
					openService: "Открыть сервис",
				}
			: {
					placeholder: "Search commands, servers, and tunnels",
					empty: "Nothing found",
					pages: "Pages",
					servers: "Servers",
					services: "Tunnels",
					open: "Open",
					openFiles: "Open files",
					test: "Test SSH",
					start: "Start tunnel",
					stop: "Stop tunnel",
					openService: "Open service",
				};

	const pageLabels: Record<AppPage, string> =
		language === "ru"
			? {
					dashboard: "Обзор",
					servers: "Сервера",
					files: "Файлы",
					tunnels: "Туннели",
					keys: "SSH-ключи",
					import: "Импорт / Экспорт",
					help: "Помощь",
					diagnostics: "Диагностика",
					settings: "Настройки",
				}
			: {
					dashboard: "Dashboard",
					servers: "Servers",
					files: "Files",
					tunnels: "Tunnels",
					keys: "SSH Keys",
					import: "Import / Export",
					help: "Help",
					diagnostics: "Diagnostics",
					settings: "Settings",
				};

	const items = useMemo<CommandItem[]>(() => {
		const pageItems = (Object.keys(pageLabels) as AppPage[]).map((page) => ({
			id: `page:${page}`,
			title: pageLabels[page],
			subtitle: copy.open,
			group: copy.pages,
			icon: pageIcons[page],
			keywords: `${page} ${pageLabels[page]}`,
			onRun: () => onNavigate(page),
		}));

		const serverItems = servers.flatMap((server) => [
			{
				id: `server:${server.id}:open`,
				title: server.name,
				subtitle: `${copy.open} · ${server.username}@${server.host}:${server.port}`,
				group: copy.servers,
				icon: <ServerIcon size={17} />,
				keywords: `${server.name} ${server.host} ${server.username} server ssh`,
				onRun: () => {
					onSelectServer(server.id);
					onNavigate("servers");
				},
			},
			{
				id: `server:${server.id}:files`,
				title: `${copy.openFiles}: ${server.name}`,
				subtitle: `${server.username}@${server.host}:${server.port}`,
				group: copy.servers,
				icon: <FolderOpen size={17} />,
				keywords: `${server.name} ${server.host} files sftp`,
				onRun: () => onOpenFiles(server),
			},
			{
				id: `server:${server.id}:test`,
				title: `${copy.test}: ${server.name}`,
				subtitle: `${server.username}@${server.host}:${server.port}`,
				group: copy.servers,
				icon: <Activity size={17} />,
				keywords: `${server.name} ${server.host} test ssh connection`,
				onRun: () => onTestServer(server),
			},
		]);

		const serviceItems = servers.flatMap((server) =>
			(servicesByServer[server.id] ?? []).flatMap((service) => {
				const active = activeServiceTunnels[service.id] ?? false;
				const canOpen = active && (service.type === "http" || service.type === "s3");
				const base = [
					{
						id: `service:${service.id}:toggle`,
						title: `${active ? copy.stop : copy.start}: ${service.name}`,
						subtitle: `${server.name} · 127.0.0.1:${service.localPort} -> ${service.remoteHost}:${service.remotePort}`,
						group: copy.services,
						icon: active ? (
							<Square size={15} fill="currentColor" />
						) : (
							<Play size={16} fill="currentColor" />
						),
						keywords: `${service.name} ${service.type} ${server.name} tunnel start stop ${service.localPort} ${service.remotePort}`,
						onRun: () => (active ? onStopService(service) : onStartService(service)),
					},
				];

				if (!canOpen) {
					return base;
				}

				return [
					...base,
					{
						id: `service:${service.id}:open`,
						title: `${copy.openService}: ${service.name}`,
						subtitle: `${server.name} · 127.0.0.1:${service.localPort}`,
						group: copy.services,
						icon: <ArrowRight size={17} />,
						keywords: `${service.name} ${service.type} ${server.name} open browser`,
						onRun: () => onOpenService(service),
					},
				];
			}),
		);

		return [...pageItems, ...serverItems, ...serviceItems];
	}, [
		activeServiceTunnels,
		copy,
		onNavigate,
		onOpenFiles,
		onOpenService,
		onSelectServer,
		onStartService,
		onStopService,
		onTestServer,
		pageLabels,
		servers,
		servicesByServer,
	]);

	const visibleItems = useMemo(() => {
		const normalized = query.trim().toLowerCase();
		if (!normalized) {
			return items.slice(0, 40);
		}

		return items
			.filter((item) =>
				`${item.title} ${item.subtitle} ${item.group} ${item.keywords}`.toLowerCase().includes(normalized),
			)
			.slice(0, 60);
	}, [items, query]);

	useEffect(() => {
		if (!open) {
			setQuery("");
			setActiveIndex(0);
			return;
		}

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		window.setTimeout(() => inputRef.current?.focus(), 0);

		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, [open]);

	useEffect(() => {
		setActiveIndex(0);
	}, [query]);

	useEffect(() => {
		if (activeIndex >= visibleItems.length) {
			setActiveIndex(Math.max(visibleItems.length - 1, 0));
		}
	}, [activeIndex, visibleItems.length]);

	const runItem = (item: CommandItem | undefined) => {
		if (!item) return;
		item.onRun();
		onClose();
	};

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();
		runItem(visibleItems[activeIndex]);
	};

	if (!open) {
		return null;
	}
	//backdrop-blur-sm for blur
	return (
		<div className="fixed inset-0 z-[80] bg-stone-950/30 px-3 py-20 sm:px-6" onMouseDown={onClose}>
			<section
				className="mx-auto flex max-h-[min(680px,calc(100vh-120px))] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-stone-200 bg-white shadow-2xl"
				onMouseDown={(event) => event.stopPropagation()}
			>
				<form onSubmit={handleSubmit} className="border-b border-stone-200 p-3">
					<label className="relative block">
						<Search
							className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
							size={18}
						/>
						<input
							ref={inputRef}
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							onKeyDown={(event) => {
								if (event.key === "Escape") {
									event.preventDefault();
									onClose();
								}
								if (event.key === "ArrowDown") {
									event.preventDefault();
									setActiveIndex((current) => Math.min(current + 1, visibleItems.length - 1));
								}
								if (event.key === "ArrowUp") {
									event.preventDefault();
									setActiveIndex((current) => Math.max(current - 1, 0));
								}
							}}
							placeholder={copy.placeholder}
							className="theme-focus-ring h-12 w-full rounded-md border border-stone-300 bg-white pl-10 pr-20 text-sm font-medium text-slate-950 outline-none transition placeholder:text-stone-400"
						/>
						<span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 gap-1 text-xs font-semibold text-stone-400 sm:flex">
							<kbd className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5">Esc</kbd>
						</span>
					</label>
				</form>

				<div className="min-h-0 overflow-y-auto p-2">
					{visibleItems.length === 0 ? (
						<div className="grid place-items-center px-4 py-12 text-sm font-medium text-stone-500">
							{copy.empty}
						</div>
					) : (
						<div className="grid gap-1">
							{visibleItems.map((item, index) => (
								<button
									key={item.id}
									className={`grid min-w-0 grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-3 py-2.5 text-left transition ${
										index === activeIndex
											? "bg-[var(--theme-primary-soft)] text-[var(--theme-primary-hover)]"
											: "text-stone-700 hover:bg-stone-50"
									}`}
									type="button"
									onMouseEnter={() => setActiveIndex(index)}
									onClick={() => runItem(item)}
								>
									<span className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-stone-500">
										{item.icon}
									</span>
									<span className="min-w-0">
										<span className="block truncate text-sm font-semibold">{item.title}</span>
										<span className="mt-0.5 block truncate text-xs text-stone-500">
											{item.subtitle}
										</span>
									</span>
									<span className="hidden rounded-md border border-stone-200 bg-white px-2 py-1 text-[11px] font-semibold text-stone-500 sm:inline">
										{item.group}
									</span>
								</button>
							))}
						</div>
					)}
				</div>
			</section>
		</div>
	);
}
