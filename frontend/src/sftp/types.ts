import { main } from "../../wailsjs/go/models";

export type SFTPEntry = main.SFTPEntry;

export type OpenRemoteFile = {
	path: string;
	name: string;
	content: string;
	savedContent: string;
	size: number;
	isSaving: boolean;
};

export type SFTPLabels = {
	title: string;
	subtitle: string;
	currentPath: string;
	quickPaths: string;
	recentFolders: string;
	noRecentFolders: string;
	dropUpload: string;
	dropUploadHint: string;
	dropUploadPending: string;
	uploadComplete: string;
	uploadOverwriteTitle: string;
	uploadOverwriteDescription: string;
	refresh: string;
	reloadFromServer: string;
	upload: string;
	newFile: string;
	newFolder: string;
	rename: string;
	delete: string;
	download: string;
	save: string;
	close: string;
	fileName: string;
	folderName: string;
	newName: string;
	empty: string;
	noFile: string;
	openFile: string;
	openFolder: string;
	directory: string;
	contextMenuHint: string;
	openExternal: string;
	openWith: string;
	openDefaultApp: string;
	openSystemApp: string;
	chooseApp: string;
	editorPresets: string;
	externalEdits: string;
	noExternalEdits: string;
	uploadExternal: string;
	uploadExternalShort: string;
	revealExternal: string;
	revealExternalShort: string;
	discardExternal: string;
	discardExternalShort: string;
	closeExternal: string;
	closeExternalShort: string;
	dirtyExternal: string;
	cleanExternal: string;
	closingExternal: string;
	checkingExternal: string;
	errorExternal: string;
	activeExternal: string;
	lastEditor: string;
	autoUploadOn: string;
	autoUploadOff: string;
	autoUploaded: string;
	confirmCloseDirtyExternal: string;
	confirmDiscardDirtyExternal: string;
	confirmDeleteTitle: string;
	confirmDeleteDescription: string;
	confirmDirtyCloseTitle: string;
	confirmDirtyCloseDescription: string;
	confirmReloadTitle: string;
	confirmReloadDescription: string;
	cancel: string;
	confirm: string;
	loading: string;
	modified: string;
	reloaded: string;
	saved: string;
	created: string;
	savedWithBackup: string;
	terminal: string;
	openTerminal: string;
	closeTerminal: string;
	terminalCwd: string;
	terminalClear: string;
	terminalInterrupt: string;
	terminalReconnect: string;
	confirmTerminalClose: string;
	resizeTerminal: string;
};

export const sftpLabelsByLanguage: Record<"en" | "ru", SFTPLabels> = {
	en: {
		title: "SFTP files",
		subtitle: "Remote file browser and editor",
		currentPath: "Current path",
		quickPaths: "Quick paths",
		recentFolders: "Recent folders",
		noRecentFolders: "No recent folders yet.",
		dropUpload: "Drop files to upload",
		dropUploadHint: "Drag local files here to upload them into the current directory.",
		dropUploadPending: "Uploading dropped files...",
		uploadComplete: "Upload complete",
		uploadOverwriteTitle: "Overwrite remote files?",
		uploadOverwriteDescription:
			"Files with the same names already exist. Existing files will be backed up before overwrite.",
		refresh: "Refresh",
		reloadFromServer: "Reload from server",
		upload: "Upload",
		newFile: "New file",
		newFolder: "New folder",
		rename: "Rename",
		delete: "Delete",
		download: "Download",
		save: "Save",
		close: "Close",
		fileName: "File name",
		folderName: "Folder name",
		newName: "New name",
		empty: "This directory is empty.",
		noFile: "Open a text file to edit it.",
		openFile: "Open file",
		openFolder: "Open folder",
		directory: "directory",
		contextMenuHint: "Right-click for upload, new folder, and other actions.",
		loading: "Loading...",
		modified: "Modified",
		saved: "Saved",
		created: "Created",
		openExternal: "Open externally",
		openWith: "Open with",
		openDefaultApp: "Default editor",
		openSystemApp: "System default app",
		chooseApp: "Choose app",
		editorPresets: "Editors",
		externalEdits: "External edits",
		noExternalEdits: "No files opened externally.",
		uploadExternal: "Upload",
		uploadExternalShort: "Upload",
		revealExternal: "Reveal",
		revealExternalShort: "Reveal",
		discardExternal: "Discard",
		discardExternalShort: "Discard",
		closeExternal: "Close",
		closeExternalShort: "Close",
		dirtyExternal: "Changed locally",
		cleanExternal: "No local changes",
		closingExternal: "Closing",
		checkingExternal: "Checking changes",
		errorExternal: "Needs attention",
		activeExternal: "active",
		lastEditor: "Last editor",
		autoUploadOn: "Auto-upload on",
		autoUploadOff: "Auto-upload off",
		autoUploaded: "External changes uploaded",
		confirmCloseDirtyExternal: "Close this external session without uploading local changes?",
		confirmDiscardDirtyExternal: "Discard local external changes?",
		confirmDeleteTitle: "Delete remote item?",
		confirmDeleteDescription: "This removes the selected remote item from the server.",
		confirmDirtyCloseTitle: "Close unsaved file?",
		confirmDirtyCloseDescription: "Local editor changes in this tab will be discarded.",
		confirmReloadTitle: "Reload from server?",
		confirmReloadDescription: "Local editor changes in this tab will be replaced with the remote file.",
		cancel: "Cancel",
		confirm: "Confirm",
		reloaded: "Reloaded from server",
		savedWithBackup: "Saved. Backup created.",
		terminal: "Terminal",
		openTerminal: "Open terminal",
		closeTerminal: "Close terminal",
		terminalCwd: "Working directory",
		terminalClear: "Clear",
		terminalInterrupt: "Interrupt",
		terminalReconnect: "Reconnect",
		confirmTerminalClose: "Close the active terminal session? Running commands in this shell will be stopped.",
		resizeTerminal: "Drag to resize terminal",
	},
	ru: {
		title: "SFTP файлы",
		subtitle: "Удаленный файловый менеджер и редактор",
		currentPath: "Текущий путь",
		quickPaths: "Быстрые пути",
		recentFolders: "Недавние папки",
		noRecentFolders: "Недавних папок пока нет.",
		dropUpload: "Отпустите файлы для загрузки",
		dropUploadHint: "Перетащите локальные файлы сюда, чтобы загрузить их в текущую директорию.",
		dropUploadPending: "Загружаем файлы...",
		uploadComplete: "Загрузка завершена",
		uploadOverwriteTitle: "Перезаписать удаленные файлы?",
		uploadOverwriteDescription: "Файлы с такими именами уже есть. Перед перезаписью будут созданы backup-копии.",
		refresh: "Обновить",
		reloadFromServer: "Перезагрузить с сервера",
		upload: "Загрузить",
		newFile: "Новый файл",
		newFolder: "Новая папка",
		rename: "Переименовать",
		delete: "Удалить",
		download: "Скачать",
		save: "Сохранить",
		close: "Закрыть",
		fileName: "Имя файла",
		folderName: "Имя папки",
		newName: "Новое имя",
		empty: "В этой директории пусто.",
		noFile: "Откройте текстовый файл для редактирования.",
		openFile: "Открыть файл",
		openFolder: "Открыть папку",
		directory: "папка",
		contextMenuHint: "Правый клик — загрузка, новая папка и другие действия.",
		loading: "Загрузка...",
		modified: "Изменен",
		saved: "Сохранен",
		created: "Создано",
		openExternal: "Открыть через редактор",
		openWith: "Открыть через",
		openDefaultApp: "Редактор по умолчанию",
		openSystemApp: "Системное приложение",
		chooseApp: "Выбрать приложение",
		editorPresets: "Редакторы",
		externalEdits: "Внешнее редактирование",
		noExternalEdits: "Нет файлов, открытых во внешнем редакторе.",
		uploadExternal: "Сохранить на сервере",
		uploadExternalShort: "Сохранить",
		revealExternal: "Открыть папку",
		revealExternalShort: "Папка",
		discardExternal: "Отменить изменения",
		discardExternalShort: "Отменить",
		closeExternal: "Закрыть",
		closeExternalShort: "Закрыть",
		dirtyExternal: "Есть локальные изменения",
		cleanExternal: "Без локальных изменений",
		closingExternal: "Закрывается",
		checkingExternal: "Проверяем изменения",
		errorExternal: "Нужна проверка",
		activeExternal: "активно",
		lastEditor: "Последний редактор",
		autoUploadOn: "Автозагрузка включена",
		autoUploadOff: "Автозагрузка выключена",
		autoUploaded: "Изменения из внешнего редактора сохранены на сервере",
		confirmCloseDirtyExternal: "Закрыть внешнюю сессию без сохранения локальных изменений на сервере?",
		confirmDiscardDirtyExternal: "Отменить локальные изменения из внешнего редактора?",
		confirmDeleteTitle: "Удалить удаленный элемент?",
		confirmDeleteDescription: "Выбранный элемент будет удален с сервера.",
		confirmDirtyCloseTitle: "Закрыть несохраненный файл?",
		confirmDirtyCloseDescription: "Локальные изменения во вкладке будут сброшены.",
		confirmReloadTitle: "Перезагрузить с сервера?",
		confirmReloadDescription: "Локальные изменения во вкладке будут заменены удаленной версией файла.",
		cancel: "Отмена",
		confirm: "Подтвердить",
		reloaded: "Перезагружено с сервера",
		savedWithBackup: "Сохранено. Backup создан.",
		terminal: "Терминал",
		openTerminal: "Открыть терминал",
		closeTerminal: "Закрыть терминал",
		terminalCwd: "Рабочая директория",
		terminalClear: "Очистить",
		terminalInterrupt: "Прервать",
		terminalReconnect: "Переподключить",
		confirmTerminalClose: "Закрыть активную сессию терминала? Команды в этой shell-сессии будут остановлены.",
		resizeTerminal: "Потяните, чтобы изменить высоту терминала",
	},
};
