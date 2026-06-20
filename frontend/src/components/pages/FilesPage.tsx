import { KeyRound, Server } from "lucide-react";
import { database } from "../../../wailsjs/go/models";
import { Language } from "../../i18n/translations";
import { EmptyState } from "../common/EmptyState";
import { PageHeader } from "../layout/PageHeader";
import { SFTPWorkspace } from "../sftp/SFTPWorkspace";
import { KeyboardShortcuts } from "../../app/keyboardShortcuts";

type FilesPageProps = {
	activeServerId: number | null;
	externalEditAutoUpload: boolean;
	externalEditor: string;
	keyboardShortcuts: KeyboardShortcuts;
	initialTerminalOpen?: boolean;
	language: Language;
	servers: database.Server[];
	terminalAutoCwd: boolean;
	terminalFontSize: number;
	onOpenKeys?: () => void;
	onOpenServers?: () => void;
	onActiveServerChange: (serverId: number | null, options?: { openTerminal?: boolean }) => void;
	onTerminalOpened?: () => void;
};

const labels = {
	en: {
		title: "Files",
		subtitle: "Browse remote directories, upload/download files, and edit small UTF-8 files over SFTP.",
		select: "Select server",
		emptyTitle: "Add a server first",
		empty: "SFTP works through a saved SSH server. Add a server, then select it here to browse remote files.",
		selectTitle: "Select a server",
		selectDescription: "Choose a saved server from the selector above to open its remote filesystem.",
		servers: "Servers",
		keys: "SSH Keys",
	},
	ru: {
		title: "Файлы",
		subtitle: "Просмотр удаленных директорий, загрузка/скачивание и редактирование маленьких UTF-8 файлов по SFTP.",
		select: "Выберите сервер",
		emptyTitle: "Сначала добавьте сервер",
		empty: "SFTP работает через сохраненный SSH-сервер. Добавьте сервер, затем выберите его здесь, чтобы открыть удаленные файлы.",
		selectTitle: "Выберите сервер",
		selectDescription: "Выберите сохраненный сервер в списке сверху, чтобы открыть его удаленную файловую систему.",
		servers: "Сервера",
		keys: "SSH-ключи",
	},
};

export function FilesPage({
	activeServerId,
	externalEditAutoUpload,
	externalEditor,
	keyboardShortcuts,
	initialTerminalOpen = false,
	language,
	servers,
	terminalAutoCwd,
	terminalFontSize,
	onOpenKeys,
	onOpenServers,
	onActiveServerChange,
	onTerminalOpened,
}: FilesPageProps) {
	const copy = labels[language];
	const activeServer = servers.find((server) => server.id === activeServerId) ?? null;

	return (
		<div className="grid min-w-0 gap-5">
			<PageHeader
				title={copy.title}
				subtitle={copy.subtitle}
				actions={
					servers.length > 0 && (
						<select
							value={activeServerId ?? ""}
							onChange={(event) =>
								onActiveServerChange(event.target.value ? Number(event.target.value) : null)
							}
							className="theme-focus-ring h-10 min-w-[240px] rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
						>
							<option value="">{copy.select}</option>
							{servers.map((server) => (
								<option key={server.id} value={server.id}>
									{server.name} · {server.username}@{server.host}
								</option>
							))}
						</select>
					)
				}
			/>

			{servers.length === 0 ? (
				<EmptyState
					icon={<Server size={22} />}
					title={copy.emptyTitle}
					description={copy.empty}
					actions={[
						...(onOpenServers ? [{ label: copy.servers, onClick: onOpenServers }] : []),
						...(onOpenKeys
							? [{ label: copy.keys, onClick: onOpenKeys, variant: "secondary" as const }]
							: []),
					]}
				/>
			) : activeServer ? (
				<SFTPWorkspace
					autoUploadEnabled={externalEditAutoUpload}
					defaultEditorPath={externalEditor}
					keyboardShortcuts={keyboardShortcuts}
					initialTerminalOpen={initialTerminalOpen}
					server={activeServer}
					language={language}
					terminalAutoCwd={terminalAutoCwd}
					terminalFontSize={terminalFontSize}
					onClose={() => onActiveServerChange(null)}
					onTerminalOpened={onTerminalOpened}
				/>
			) : (
				<EmptyState
					icon={<KeyRound size={22} />}
					title={copy.selectTitle}
					description={copy.selectDescription}
				/>
			)}
		</div>
	);
}
