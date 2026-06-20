import {
	Activity,
	BookOpen,
	ChevronDown,
	FolderOpen,
	Import,
	KeyRound,
	Network,
	Search,
	Server,
	Settings,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Language } from "../../i18n/translations";
import { HelpActionId, helpContent } from "./helpContent";

type HelpCenterProps = {
	language: Language;
	onAction?: (action: HelpActionId) => void;
};

const actionIcons: Record<HelpActionId, JSX.Element> = {
	openServers: <Server size={14} />,
	openKeys: <KeyRound size={14} />,
	openImport: <Import size={14} />,
	openTunnels: <Network size={14} />,
	openFiles: <FolderOpen size={14} />,
	openDiagnostics: <Activity size={14} />,
	openSettings: <Settings size={14} />,
};

export function HelpCenter({ language, onAction }: HelpCenterProps) {
	const [query, setQuery] = useState("");
	const [category, setCategory] = useState("all");
	const [openArticleId, setOpenArticleId] = useState<string | null>(helpContent[language][0]?.id ?? null);
	const copy =
		language === "ru"
			? {
					title: "Помощь",
					subtitle: "Короткие инструкции по основным функциям и типовым проблемам.",
					search: "Поиск по помощи",
					all: "Все темы",
					empty: "Ничего не найдено. Попробуйте другой запрос.",
					actions: {
						openServers: "Открыть сервера",
						openKeys: "Открыть SSH-ключи",
						openImport: "Импорт SSH config",
						openTunnels: "Открыть туннели",
						openFiles: "Открыть файлы",
						openDiagnostics: "Открыть диагностику",
						openSettings: "Открыть настройки",
					} as Record<HelpActionId, string>,
				}
			: {
					title: "Help",
					subtitle: "Short guides for core features and common problems.",
					search: "Search help",
					all: "All topics",
					empty: "Nothing found. Try another query.",
					actions: {
						openServers: "Open Servers",
						openKeys: "Open SSH Keys",
						openImport: "Import SSH config",
						openTunnels: "Open Tunnels",
						openFiles: "Open Files",
						openDiagnostics: "Open Diagnostics",
						openSettings: "Open Settings",
					} as Record<HelpActionId, string>,
				};
	const articles = helpContent[language];
	const categories = useMemo(() => Array.from(new Set(articles.map((article) => article.category))), [articles]);
	const normalizedQuery = query.trim().toLowerCase();
	const visibleArticles = articles.filter((article) => {
		const haystack = [article.title, article.category, ...article.body, ...article.keywords]
			.join(" ")
			.toLowerCase();
		if (category !== "all" && article.category !== category) return false;
		if (normalizedQuery && !haystack.includes(normalizedQuery)) return false;
		return true;
	});

	return (
		<section className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
			<div className="border-b border-stone-200 bg-[var(--theme-panel-muted)] p-5">
				<div className="flex items-center gap-3">
					<div className="flex h-10 w-10 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
						<BookOpen size={20} strokeWidth={2.4} />
					</div>
					<div>
						<h2 className="text-base font-semibold text-stone-950">{copy.title}</h2>
						<p className="text-sm text-stone-500">{copy.subtitle}</p>
					</div>
				</div>
				<div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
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
						value={category}
						onChange={(event) => setCategory(event.target.value)}
						className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
					>
						<option value="all">{copy.all}</option>
						{categories.map((item) => (
							<option key={item} value={item}>
								{item}
							</option>
						))}
					</select>
				</div>
			</div>

			<div className="grid gap-2 p-5">
				{visibleArticles.length === 0 ? (
					<div className="rounded-md border border-dashed border-stone-300 bg-[#fbfaf7] px-4 py-6 text-center text-sm text-stone-500">
						{copy.empty}
					</div>
				) : (
					visibleArticles.map((article) => {
						const open = openArticleId === article.id;
						return (
							<article
								key={article.id}
								className="overflow-hidden rounded-md border border-stone-200 bg-[#fbfaf7]"
							>
								<button
									className="flex w-full min-w-0 items-center justify-between gap-3 p-4 text-left"
									type="button"
									onClick={() => setOpenArticleId(open ? null : article.id)}
								>
									<span className="min-w-0">
										<span className="block text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
											{article.category}
										</span>
										<span className="mt-1 block break-words text-sm font-semibold text-stone-950">
											{article.title}
										</span>
									</span>
									<ChevronDown
										className={`shrink-0 text-stone-500 transition ${open ? "rotate-180" : ""}`}
										size={16}
									/>
								</button>
								{open && (
									<div className="grid gap-2 border-t border-stone-200 bg-white p-4">
										{article.body.map((paragraph) => (
											<p key={paragraph} className="break-words text-sm leading-6 text-stone-600">
												{paragraph}
											</p>
										))}
										{onAction && article.actions && article.actions.length > 0 && (
											<div className="mt-2 flex flex-wrap gap-2">
												{article.actions.map((action) => (
													<button
														key={action}
														className="inline-flex h-9 max-w-full items-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
														type="button"
														onClick={() => onAction(action)}
													>
														{actionIcons[action]}
														<span className="break-words text-left">
															{copy.actions[action]}
														</span>
													</button>
												))}
											</div>
										)}
									</div>
								)}
							</article>
						);
					})
				)}
			</div>
		</section>
	);
}
