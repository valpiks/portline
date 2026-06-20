import { Activity, CircleHelp, FolderOpen, Gauge, Import, KeyRound, Network, Server, Settings } from "lucide-react";
import { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { Language } from "../../i18n/translations";

export type AppPage =
	| "dashboard"
	| "servers"
	| "files"
	| "tunnels"
	| "keys"
	| "import"
	| "help"
	| "diagnostics"
	| "settings";

type AppShellProps = {
	children: ReactNode;
	language: Language;
	serverCount: number;
};

const pageLabels: Record<Language, Record<AppPage, string>> = {
	en: {
		dashboard: "Dashboard",
		servers: "Servers",
		files: "Files",
		tunnels: "Tunnels",
		keys: "SSH Keys",
		import: "Import / Export",
		help: "Help",
		diagnostics: "Diagnostics",
		settings: "Settings",
	},
	ru: {
		dashboard: "Обзор",
		servers: "Сервера",
		files: "Файлы",
		tunnels: "Туннели",
		keys: "SSH-ключи",
		import: "Импорт / Экспорт",
		help: "Помощь",
		diagnostics: "Диагностика",
		settings: "Настройки",
	},
};

const navItems: Array<{ page: AppPage; icon: ReactNode }> = [
	{ page: "dashboard", icon: <Gauge size={18} /> },
	{ page: "servers", icon: <Server size={18} /> },
	{ page: "files", icon: <FolderOpen size={18} /> },
	{ page: "tunnels", icon: <Network size={18} /> },
	{ page: "keys", icon: <KeyRound size={18} /> },
	{ page: "import", icon: <Import size={18} /> },
	{ page: "help", icon: <CircleHelp size={18} /> },
	{ page: "diagnostics", icon: <Activity size={18} /> },
	{ page: "settings", icon: <Settings size={18} /> },
];

export const pagePaths: Record<AppPage, string> = {
	dashboard: "/dashboard",
	servers: "/servers",
	files: "/files",
	tunnels: "/tunnels",
	keys: "/keys",
	import: "/import",
	help: "/help",
	diagnostics: "/diagnostics",
	settings: "/settings",
};

export const setupPath = "/setup";

export function AppShell({ children, language, serverCount }: AppShellProps) {
	const labels = pageLabels[language];

	return (
		<main className="theme-app min-h-[100dvh] text-slate-950">
			<div className="grid min-h-[100dvh] lg:grid-cols-[232px_minmax(0,1fr)]">
				<aside className="theme-shell border-b border-stone-200 lg:sticky lg:top-0 lg:h-[100dvh] lg:border-b-0 lg:border-r lg:border-stone-800">
					<div className="flex h-full flex-col gap-5 p-4">
						<div className="flex items-center gap-3 rounded-md bg-white/[0.06] p-3">
							<div className="theme-shell-logo flex h-10 w-10 items-center justify-center rounded-md">
								<Network size={21} strokeWidth={2.4} />
							</div>
							<div className="min-w-0">
								<div className="truncate text-base font-semibold">Portline</div>
								<div className="theme-shell-muted text-xs font-medium">{serverCount} saved hosts</div>
							</div>
						</div>

						<nav className="grid gap-1 sm:grid-cols-3 lg:grid-cols-1">
							{navItems.map((item) => {
								return (
									<NavLink
										key={item.page}
										className={({ isActive }) =>
											`flex h-10 min-w-0 items-center gap-3 rounded-md px-3 text-left text-sm font-semibold transition ${
												isActive
													? "theme-nav-active"
													: "theme-shell-muted hover:bg-white/[0.08] hover:text-white"
											}`
										}
										to={pagePaths[item.page]}
									>
										<span className="shrink-0">{item.icon}</span>
										<span className="truncate">{labels[item.page]}</span>
									</NavLink>
								);
							})}
						</nav>
					</div>
				</aside>

				<section className="min-w-0">
					<div className="mx-auto flex w-full max-w-[1360px] flex-col gap-5 px-4 py-5 sm:px-6 lg:px-7">
						{children}
					</div>
				</section>
			</div>
		</main>
	);
}
