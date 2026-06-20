export type Language = "en" | "ru";

export type TranslationKey =
	| "addServer.host"
	| "addServer.name"
	| "addServer.placeholderHost"
	| "addServer.placeholderName"
	| "addServer.placeholderUsername"
	| "addServer.port"
	| "addServer.submit"
	| "addServer.subtitle"
	| "addServer.title"
	| "addServer.username"
	| "app.auth"
	| "app.secureWorkspace"
	| "app.servers"
	| "app.store"
	| "app.subtitle"
	| "app.title"
	| "common.cancel"
	| "common.clear"
	| "common.copied"
	| "common.copy"
	| "common.delete"
	| "common.edit"
	| "common.save"
	| "common.selectAll"
	| "importExport.chooseExport"
	| "importExport.chooseImport"
	| "importExport.copies"
	| "importExport.drop"
	| "importExport.exists"
	| "importExport.export"
	| "importExport.lastExportPath"
	| "importExport.merge"
	| "importExport.noChecked"
	| "importExport.reading"
	| "importExport.saved"
	| "importExport.selected"
	| "importExport.services"
	| "importExport.subtitle"
	| "importExport.title"
	| "settings.english"
	| "settings.language"
	| "settings.russian"
	| "settings.subtitle"
	| "settings.title"
	| "servers.empty"
	| "servers.of"
	| "servers.savedHosts"
	| "servers.search"
	| "servers.title"
	| "serverCard.active"
	| "serverCard.addService"
	| "serverCard.attachKey"
	| "serverCard.attachSavedKey"
	| "serverCard.attachedKeys"
	| "serverCard.detach"
	| "serverCard.editServer"
	| "serverCard.editService"
	| "serverCard.inactive"
	| "serverCard.installPublicKey"
	| "serverCard.localPort"
	| "serverCard.noAttachedKeys"
	| "serverCard.noServices"
	| "serverCard.oneTimePassword"
	| "serverCard.open"
	| "serverCard.ready"
	| "serverCard.remoteHost"
	| "serverCard.remotePort"
	| "serverCard.savedServices"
	| "serverCard.selectKey"
	| "serverCard.services"
	| "serverCard.sshKeys"
	| "serverCard.start"
	| "serverCard.stop"
	| "serverCard.testSsh"
	| "serverCard.type"
	| "ssh.addExisting"
	| "ssh.addKey"
	| "ssh.addToAgent"
	| "ssh.createKey"
	| "ssh.createNew"
	| "ssh.fileName"
	| "ssh.found"
	| "ssh.inAgent"
	| "ssh.noDiscovered"
	| "ssh.noSaved"
	| "ssh.notInAgent"
	| "ssh.optional"
	| "ssh.passphrase"
	| "ssh.passphraseIfNeeded"
	| "ssh.privateKeyPath"
	| "ssh.publicKeyPath"
	| "ssh.repeat"
	| "ssh.savedKeys"
	| "ssh.scan"
	| "ssh.title"
	| "ssh.use";

export type Translator = (key: TranslationKey) => string;

export const translations: Record<Language, Record<TranslationKey, string>> = {
	en: {
		"addServer.host": "Host",
		"addServer.name": "Name",
		"addServer.placeholderHost": "example.com",
		"addServer.placeholderName": "Production VPS",
		"addServer.placeholderUsername": "root",
		"addServer.port": "Port",
		"addServer.submit": "Add server",
		"addServer.subtitle": "Create a saved SSH target.",
		"addServer.title": "Add server",
		"addServer.username": "Username",
		"app.auth": "Auth",
		"app.secureWorkspace": "Secure workspace",
		"app.servers": "Servers",
		"app.store": "Store",
		"app.subtitle": "Hosts, saved services, and ssh-agent keys in one focused desktop console.",
		"app.title": "Portline",
		"common.cancel": "Cancel",
		"common.clear": "Clear",
		"common.copied": "Copied",
		"common.copy": "Copy",
		"common.delete": "Delete",
		"common.edit": "Edit",
		"common.save": "Save",
		"common.selectAll": "Select all",
		"importExport.chooseExport": "Choose location and export",
		"importExport.chooseImport": "Choose config file",
		"importExport.copies": "Copies",
		"importExport.drop": "Drop config file here",
		"importExport.exists": "exists",
		"importExport.export": "Export",
		"importExport.lastExportPath": "Last export path",
		"importExport.merge": "Merge",
		"importExport.noChecked": "No checked servers means export all.",
		"importExport.reading": "Reading config...",
		"importExport.saved": "Saved",
		"importExport.selected": "selected",
		"importExport.services": "services",
		"importExport.subtitle": "Choose exact servers and services.",
		"importExport.title": "Import config",
		"settings.english": "English",
		"settings.language": "Interface language",
		"settings.russian": "Russian",
		"settings.subtitle": "Interface language and application preferences.",
		"settings.title": "Settings",
		"servers.empty": "No servers yet.",
		"servers.of": "of",
		"servers.savedHosts": "saved hosts",
		"servers.search": "Search servers",
		"servers.title": "Servers",
		"serverCard.active": "Active",
		"serverCard.addService": "Add service",
		"serverCard.attachKey": "Attach key",
		"serverCard.attachSavedKey": "Attach saved key",
		"serverCard.attachedKeys": "attached keys",
		"serverCard.detach": "Detach",
		"serverCard.editServer": "Edit server",
		"serverCard.editService": "Edit service",
		"serverCard.inactive": "Inactive",
		"serverCard.installPublicKey": "Install public key",
		"serverCard.localPort": "Local port",
		"serverCard.noAttachedKeys": "No app key selected for this server.",
		"serverCard.noServices": "No services saved for this server.",
		"serverCard.oneTimePassword": "One-time server password",
		"serverCard.open": "Open",
		"serverCard.ready": "Ready for SSH check",
		"serverCard.remoteHost": "Remote host",
		"serverCard.remotePort": "Remote port",
		"serverCard.savedServices": "saved services",
		"serverCard.selectKey": "Select key",
		"serverCard.services": "Services",
		"serverCard.sshKeys": "SSH keys",
		"serverCard.start": "Start",
		"serverCard.stop": "Stop",
		"serverCard.testSsh": "Test SSH",
		"serverCard.type": "Type",
		"ssh.addExisting": "Add existing key",
		"ssh.addKey": "Add key",
		"ssh.addToAgent": "Add to agent",
		"ssh.createKey": "Create key",
		"ssh.createNew": "Create new key",
		"ssh.fileName": "File name",
		"ssh.found": "Found on this computer",
		"ssh.inAgent": "In agent",
		"ssh.noDiscovered": "No local SSH keys found yet.",
		"ssh.noSaved": "No saved SSH keys.",
		"ssh.notInAgent": "Not in agent",
		"ssh.optional": "Optional",
		"ssh.passphrase": "Passphrase",
		"ssh.passphraseIfNeeded": "Passphrase, if needed",
		"ssh.privateKeyPath": "Private key path",
		"ssh.publicKeyPath": "Public key path",
		"ssh.repeat": "Repeat",
		"ssh.savedKeys": "Saved keys",
		"ssh.scan": "Scan",
		"ssh.title": "SSH keys",
		"ssh.use": "Use",
	},
	ru: {
		"addServer.host": "Хост",
		"addServer.name": "Название",
		"addServer.placeholderHost": "example.com",
		"addServer.placeholderName": "Production VPS",
		"addServer.placeholderUsername": "root",
		"addServer.port": "Порт",
		"addServer.submit": "Добавить сервер",
		"addServer.subtitle": "Создать сохраненную SSH-цель.",
		"addServer.title": "Добавить сервер",
		"addServer.username": "Пользователь",
		"app.auth": "Авторизация",
		"app.secureWorkspace": "Рабочая зона",
		"app.servers": "Сервера",
		"app.store": "Хранилище",
		"app.subtitle": "Сервера, сохраненные сервисы и ключи ssh-agent в одном desktop-приложении.",
		"app.title": "SSH Клиент",
		"common.cancel": "Отмена",
		"common.clear": "Очистить",
		"common.copied": "Скопировано",
		"common.copy": "Копировать",
		"common.delete": "Удалить",
		"common.edit": "Изменить",
		"common.save": "Сохранить",
		"common.selectAll": "Выбрать все",
		"importExport.chooseExport": "Выбрать место и экспортировать",
		"importExport.chooseImport": "Выбрать файл конфига",
		"importExport.copies": "Копии",
		"importExport.drop": "Перетащите файл конфига сюда",
		"importExport.exists": "уже есть",
		"importExport.export": "Экспорт",
		"importExport.lastExportPath": "Последний путь экспорта",
		"importExport.merge": "Объединить",
		"importExport.noChecked": "Если ничего не выбрано, экспортируются все сервера.",
		"importExport.reading": "Читаю конфиг...",
		"importExport.saved": "Сохранено",
		"importExport.selected": "выбрано",
		"importExport.services": "сервисов",
		"importExport.subtitle": "Выберите конкретные сервера и сервисы.",
		"importExport.title": "Импорт конфига",
		"settings.english": "Английский",
		"settings.language": "Язык интерфейса",
		"settings.russian": "Русский",
		"settings.subtitle": "Язык интерфейса и настройки приложения.",
		"settings.title": "Настройки",
		"servers.empty": "Серверов пока нет.",
		"servers.of": "из",
		"servers.savedHosts": "сохраненных хостов",
		"servers.search": "Поиск серверов",
		"servers.title": "Сервера",
		"serverCard.active": "Активен",
		"serverCard.addService": "Добавить сервис",
		"serverCard.attachKey": "Привязать ключ",
		"serverCard.attachSavedKey": "Привязать сохраненный ключ",
		"serverCard.attachedKeys": "привязанных ключей",
		"serverCard.detach": "Отвязать",
		"serverCard.editServer": "Изменить сервер",
		"serverCard.editService": "Изменить сервис",
		"serverCard.inactive": "Неактивен",
		"serverCard.installPublicKey": "Установить публичный ключ",
		"serverCard.localPort": "Локальный порт",
		"serverCard.noAttachedKeys": "Для этого сервера не выбран ключ в приложении.",
		"serverCard.noServices": "Для этого сервера нет сохраненных сервисов.",
		"serverCard.oneTimePassword": "Одноразовый пароль сервера",
		"serverCard.open": "Открыть",
		"serverCard.ready": "Готов к проверке SSH",
		"serverCard.remoteHost": "Удаленный хост",
		"serverCard.remotePort": "Удаленный порт",
		"serverCard.savedServices": "сохраненных сервисов",
		"serverCard.selectKey": "Выберите ключ",
		"serverCard.services": "Сервисы",
		"serverCard.sshKeys": "SSH-ключи",
		"serverCard.start": "Запустить",
		"serverCard.stop": "Остановить",
		"serverCard.testSsh": "Проверить SSH",
		"serverCard.type": "Тип",
		"ssh.addExisting": "Добавить существующий ключ",
		"ssh.addKey": "Добавить ключ",
		"ssh.addToAgent": "Добавить в agent",
		"ssh.createKey": "Создать ключ",
		"ssh.createNew": "Создать новый ключ",
		"ssh.fileName": "Имя файла",
		"ssh.found": "Найдено на этом компьютере",
		"ssh.inAgent": "В agent",
		"ssh.noDiscovered": "Локальные SSH-ключи пока не найдены.",
		"ssh.noSaved": "Сохраненных SSH-ключей нет.",
		"ssh.notInAgent": "Не в agent",
		"ssh.optional": "Опционально",
		"ssh.passphrase": "Пароль ключа",
		"ssh.passphraseIfNeeded": "Пароль ключа, если нужен",
		"ssh.privateKeyPath": "Путь приватного ключа",
		"ssh.publicKeyPath": "Путь публичного ключа",
		"ssh.repeat": "Повтор",
		"ssh.savedKeys": "Сохраненные ключи",
		"ssh.scan": "Сканировать",
		"ssh.title": "SSH-ключи",
		"ssh.use": "Использовать",
	},
};
