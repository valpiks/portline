import { Activity, RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { database } from "../../../wailsjs/go/models";
import { Language } from "../../i18n/translations";
import { PageHeader } from "../layout/PageHeader";

type DiagnosticsPageProps = {
	history: database.ConnectionHistoryEntry[];
	language: Language;
	loading?: boolean;
	onRefresh: () => void;
};

export function DiagnosticsPage({ history, language, loading = false, onRefresh }: DiagnosticsPageProps) {
	const copy =
		language === "ru"
			? {
					title: "Диагностика",
					subtitle: "Техническая история SSH-проверок и запусков туннелей.",
					refresh: "Обновить",
					empty: "Истории подключений пока нет.",
					server: "Сервер",
					kind: "Тип",
					status: "Статус",
					time: "Время",
					error: "Ошибка",
					success: "Успех",
					failed: "Ошибка",
					search: "Поиск диагностики",
					allServers: "Все сервера",
					allKinds: "Все типы",
					allStatuses: "Все статусы",
					sshTest: "SSH test",
					tunnel: "Tunnel",
					noMatches: "Ничего не найдено.",
				}
			: {
					title: "Diagnostics",
					subtitle: "Technical history of SSH checks and tunnel starts.",
					refresh: "Refresh",
					empty: "No connection history yet.",
					server: "Server",
					kind: "Kind",
					status: "Status",
					time: "Time",
					error: "Error",
					success: "Success",
					failed: "Failed",
					search: "Search diagnostics",
					allServers: "All servers",
					allKinds: "All kinds",
					allStatuses: "All statuses",
					sshTest: "SSH test",
					tunnel: "Tunnel",
					noMatches: "Nothing found.",
				};
	const [query, setQuery] = useState("");
	const [serverFilter, setServerFilter] = useState("all");
	const [kindFilter, setKindFilter] = useState("all");
	const [statusFilter, setStatusFilter] = useState("all");
	const serverOptions = useMemo(
		() => Array.from(new Set(history.map((entry) => entry.serverName).filter(Boolean))).sort(),
		[history],
	);
	const visibleHistory = useMemo(() => {
		const normalizedQuery = query.trim().toLowerCase();

		return history.filter((entry) => {
			if (serverFilter !== "all" && entry.serverName !== serverFilter) {
				return false;
			}
			if (kindFilter !== "all" && entry.kind !== kindFilter) {
				return false;
			}
			if (statusFilter === "success" && !entry.success) {
				return false;
			}
			if (statusFilter === "failed" && entry.success) {
				return false;
			}
			if (!normalizedQuery) {
				return true;
			}

			return [
				entry.serverName,
				entry.serviceName,
				entry.username,
				entry.host,
				String(entry.port),
				entry.kind,
				entry.errorMessage,
				entry.createdAt,
			].some((value) =>
				String(value ?? "")
					.toLowerCase()
					.includes(normalizedQuery),
			);
		});
	}, [history, kindFilter, query, serverFilter, statusFilter]);

	return (
		<div className="grid min-w-0 gap-5">
			<PageHeader
				title={copy.title}
				subtitle={copy.subtitle}
				actions={
					<button
						className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 disabled:text-stone-400"
						type="button"
						disabled={loading}
						onClick={onRefresh}
					>
						<RefreshCw className={loading ? "animate-spin" : ""} size={16} />
						{copy.refresh}
					</button>
				}
			/>

			<section className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
				{history.length === 0 ? (
					<div className="grid place-items-center gap-3 p-10 text-center text-sm text-stone-500">
						<Activity size={24} />
						{copy.empty}
					</div>
				) : (
					<>
						<div className="grid gap-3 border-b border-stone-200 bg-white p-4 lg:grid-cols-[minmax(220px,1fr)_180px_150px_160px]">
							<label className="theme-focus-ring grid h-10 min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center rounded-md border border-stone-300 bg-white text-sm text-slate-950 transition focus-within:border-[var(--theme-primary)]">
								<Search className="ml-3 text-stone-400" size={15} />
								<input
									value={query}
									onChange={(event) => setQuery(event.target.value)}
									placeholder={copy.search}
									className="h-full min-w-0 bg-transparent px-2 outline-none"
								/>
							</label>
							<select
								value={serverFilter}
								onChange={(event) => setServerFilter(event.target.value)}
								className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
							>
								<option value="all">{copy.allServers}</option>
								{serverOptions.map((server) => (
									<option key={server} value={server}>
										{server}
									</option>
								))}
							</select>
							<select
								value={kindFilter}
								onChange={(event) => setKindFilter(event.target.value)}
								className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
							>
								<option value="all">{copy.allKinds}</option>
								<option value="ssh">{copy.sshTest}</option>
								<option value="tunnel">{copy.tunnel}</option>
							</select>
							<select
								value={statusFilter}
								onChange={(event) => setStatusFilter(event.target.value)}
								className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
							>
								<option value="all">{copy.allStatuses}</option>
								<option value="success">{copy.success}</option>
								<option value="failed">{copy.failed}</option>
							</select>
						</div>

						{visibleHistory.length === 0 ? (
							<div className="grid place-items-center gap-3 p-10 text-center text-sm text-stone-500">
								<Activity size={24} />
								{copy.noMatches}
							</div>
						) : (
							<div className="overflow-x-auto">
								<table className="w-full min-w-[860px] text-left text-sm">
									<thead className="border-b border-stone-200 bg-[var(--theme-panel-muted)] text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
										<tr>
											<th className="px-4 py-3">{copy.server}</th>
											<th className="px-4 py-3">{copy.kind}</th>
											<th className="px-4 py-3">{copy.status}</th>
											<th className="px-4 py-3">{copy.time}</th>
											<th className="px-4 py-3">{copy.error}</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-stone-100">
										{visibleHistory.map((entry) => (
											<tr key={entry.id} className="align-top">
												<td className="px-4 py-3">
													<div className="font-semibold text-stone-950">
														{entry.serverName}
													</div>
													<div className="mt-1 break-all text-xs text-stone-500">
														{entry.username}@{entry.host}:{entry.port}
													</div>
													{entry.serviceName && (
														<div className="mt-1 text-xs text-stone-500">
															{entry.serviceName}
														</div>
													)}
												</td>
												<td className="px-4 py-3 text-stone-700">
													{entry.kind === "tunnel" ? copy.tunnel : copy.sshTest}
												</td>
												<td className="px-4 py-3">
													<span
														className={`rounded-md px-2 py-1 text-xs font-semibold ${entry.success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}
													>
														{entry.success ? copy.success : copy.failed}
													</span>
												</td>
												<td className="px-4 py-3 text-stone-600">{entry.createdAt}</td>
												<td className="px-4 py-3">
													<div
														className={`max-w-[420px] break-words rounded-md px-2 py-1.5 text-xs ${entry.errorMessage ? "border border-red-100 bg-red-50 text-red-700" : "text-stone-400"}`}
													>
														{entry.errorMessage || "-"}
													</div>
												</td>
											</tr>
										))}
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
