import { Code2, Download, FolderOpen, Keyboard, Palette, RefreshCw, Settings, Trash2 } from 'lucide-react'
import { type KeyboardEvent } from 'react'
import { Language, Translator } from '../i18n/translations'
import { ThemeColors, ThemePresetId, themePresets } from '../theme/theme'
import { main } from '../../wailsjs/go/models'
import { formatExternalEditorLabel } from '../sftp/externalEditorLabel'
import { KeyboardShortcuts, defaultKeyboardShortcuts, formatShortcut, shortcutFromKeyboardEvent } from '../app/keyboardShortcuts'

type SettingsPanelProps = {
  autoCheckUpdates: boolean
  customTheme: ThemeColors
  externalEditAutoUpload: boolean
  externalEditor: string
  language: Language
  keyboardShortcuts: KeyboardShortcuts
  terminalAutoCwd: boolean
  terminalFontSize: number
  themeId: ThemePresetId
  updateChecked: boolean
  updateChecking: boolean
  updateError: string
  updateInfo: main.UpdateInfo | null
  currentAppVersion: string
  onAutoCheckUpdatesChange: (enabled: boolean) => void
  onCheckForUpdates: () => void
  onCustomThemeChange: (colors: ThemeColors) => void
  onExternalEditAutoUploadChange: (enabled: boolean) => void
  onExternalEditorChange: (editor: string) => void
  onChooseExternalEditor: () => void
  onLanguageChange: (language: Language) => void
  onKeyboardShortcutsChange: (shortcuts: KeyboardShortcuts) => void
  onOpenUpdateDownloadPage: () => void
  onClearLocalAppData: () => void
  onRestartOnboarding?: () => void
  onTerminalAutoCwdChange: (enabled: boolean) => void
  onTerminalFontSizeChange: (fontSize: number) => void
  onThemeChange: (themeId: ThemePresetId) => void
  t: Translator
}

const editableColorFields: Array<{ key: keyof ThemeColors; en: string; ru: string }> = [
  { key: 'appBg', en: 'Window background', ru: 'Фон всего окна' },
  { key: 'shellBg', en: 'Sidebar background', ru: 'Фон бокового меню' },
  { key: 'shellText', en: 'Sidebar text', ru: 'Текст в боковом меню' },
  { key: 'primary', en: 'Main buttons and selected menu items', ru: 'Основные кнопки и выбранные пункты' },
  { key: 'primaryHover', en: 'Main buttons on hover', ru: 'Основные кнопки при наведении' },
  { key: 'primaryText', en: 'Text on main buttons', ru: 'Текст на основных кнопках' },
  { key: 'primarySoft', en: 'Light accent blocks', ru: 'Светлые акцентные блоки' },
  { key: 'panelMuted', en: 'Headers and soft panels', ru: 'Шапки и мягкие панели' },
  { key: 'focus', en: 'Active field outline', ru: 'Подсветка активных полей' },
  { key: 'scrollbarThumb', en: 'Scrollbar thumb', ru: 'Ползунок прокрутки' },
  { key: 'scrollbarThumbHover', en: 'Scrollbar thumb on hover', ru: 'Ползунок при наведении' },
]

export function SettingsPanel({
  autoCheckUpdates,
  customTheme,
  externalEditAutoUpload,
  externalEditor,
  language,
  keyboardShortcuts,
  terminalAutoCwd,
  terminalFontSize,
  themeId,
  updateChecked,
  updateChecking,
  updateError,
  updateInfo,
  currentAppVersion,
  onAutoCheckUpdatesChange,
  onCheckForUpdates,
  onCustomThemeChange,
  onExternalEditAutoUploadChange,
  onExternalEditorChange,
  onChooseExternalEditor,
  onLanguageChange,
  onKeyboardShortcutsChange,
  onOpenUpdateDownloadPage,
  onClearLocalAppData,
  onRestartOnboarding,
  onTerminalAutoCwdChange,
  onTerminalFontSizeChange,
  onThemeChange,
  t,
}: SettingsPanelProps) {
  const themeChoices = [
    ...themePresets,
    {
      id: 'custom' as const,
      name: 'Custom',
      colors: customTheme,
    },
  ]
  const setCustomColor = (key: keyof ThemeColors, value: string) => {
    onCustomThemeChange({
      ...customTheme,
      [key]: value,
    })
  }
  const hasUpdate = Boolean(updateInfo?.hasUpdate)
  const externalEditorLabel = formatExternalEditorLabel(externalEditor)
  const displayedCurrentVersion = updateInfo?.currentVersion || currentAppVersion || 'unknown'
  const shortcutRows: Array<{ key: keyof KeyboardShortcuts; en: string; ru: string; hint: string }> = [
    { key: 'commandPalette', en: 'Command palette', ru: 'Палитра команд', hint: formatShortcut(defaultKeyboardShortcuts.commandPalette) },
    { key: 'saveFile', en: 'Save open file', ru: 'Сохранить открытый файл', hint: formatShortcut(defaultKeyboardShortcuts.saveFile) },
    { key: 'closeTerminal', en: 'Close terminal', ru: 'Закрыть терминал', hint: formatShortcut(defaultKeyboardShortcuts.closeTerminal) },
    { key: 'exitFullscreen', en: 'Exit Files fullscreen', ru: 'Выйти из fullscreen файлов', hint: formatShortcut(defaultKeyboardShortcuts.exitFullscreen) },
  ]
  const captureShortcut = (event: KeyboardEvent<HTMLInputElement>, key: keyof KeyboardShortcuts) => {
    if (['Control', 'Meta', 'Alt', 'Shift'].includes(event.key)) {
      return
    }

    event.preventDefault()
    event.stopPropagation()
    onKeyboardShortcutsChange({
      ...keyboardShortcuts,
      [key]: shortcutFromKeyboardEvent(event),
    })
  }
  const updateStatus = updateError
    ? updateError
    : updateInfo
      ? hasUpdate
        ? language === 'ru'
          ? `Доступна версия ${updateInfo.latestVersion}. Установлена ${displayedCurrentVersion}.`
          : `Version ${updateInfo.latestVersion} is available. Installed ${displayedCurrentVersion}.`
        : language === 'ru'
          ? `Обновлений нет. Установлена ${displayedCurrentVersion}.`
          : `No updates found. Installed ${displayedCurrentVersion}.`
      : updateChecked
        ? language === 'ru'
          ? 'Проверка завершена.'
          : 'Check complete.'
        : language === 'ru'
          ? 'Проверка еще не выполнялась.'
          : 'Updates have not been checked yet.'

  return (
    <aside className="grid gap-5">
    <section className="rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="rounded-t-lg border-b border-stone-200 bg-[var(--theme-panel-muted)] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
              <Settings size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h2 className="text-base font-semibold">{t('settings.title')}</h2>
              <p className="text-sm text-stone-500">{t('settings.subtitle')}</p>
            </div>
          </div>
          {onRestartOnboarding && (
            <button
              className="inline-flex h-10 items-center justify-center rounded-md border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
              type="button"
              onClick={onRestartOnboarding}
            >
              {language === 'ru' ? 'Открыть мастер настройки' : 'Open setup guide'}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-5 p-5">
        <section className="grid gap-3 rounded-md border border-stone-200 bg-white p-4">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              {language === 'ru' ? 'Основные настройки' : 'General'}
            </h3>
            <p className="mt-1 text-sm text-stone-500">
              {language === 'ru'
                ? 'Выберите язык интерфейса.'
                : 'Choose the interface language.'}
            </p>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
            {t('settings.language')}
            <select
              value={language}
              onChange={(event) => onLanguageChange(event.target.value as Language)}
              className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
            >
              <option value="en">{t('settings.english')}</option>
              <option value="ru">{t('settings.russian')}</option>
            </select>
          </label>
        </section>

        <section className="grid gap-4 rounded-md border border-stone-200 bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
              <RefreshCw size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-stone-900">
                {language === 'ru' ? 'Обновления' : 'Updates'}
              </h3>
              <p className="mt-1 text-sm text-stone-500">
                {language === 'ru'
                  ? 'Проверяйте новые версии вручную или автоматически при запуске.'
                  : 'Check for new versions manually or automatically at startup.'}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-700">
            <span className="font-semibold">{language === 'ru' ? 'Текущая версия: ' : 'Current version: '}</span>
            <span>{displayedCurrentVersion}</span>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
            <div className={`rounded-md border px-3 py-2 text-sm ${
              updateError
                ? 'border-red-200 bg-red-50 text-red-800'
                : hasUpdate
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-stone-200 bg-stone-50 text-stone-700'
            }`}>
              <div className="font-semibold">
                <span className={`block whitespace-normal break-words ${updateError ? 'max-h-12 overflow-hidden' : ''}`}>
                  {updateChecking
                    ? language === 'ru' ? 'Проверяю обновления...' : 'Checking for updates...'
                    : updateStatus}
                </span>
              </div>
              {!updateError && updateInfo?.publishedAt && (
                <div className="mt-1 text-xs opacity-80">
                  {language === 'ru' ? 'Опубликовано: ' : 'Published: '}
                  {new Date(updateInfo.publishedAt).toLocaleString()}
                </div>
              )}
              {!updateError && updateInfo?.platform && (
                <div className="mt-1 text-xs opacity-80">
                  {language === 'ru' ? 'Платформа: ' : 'Platform: '}
                  {updateInfo.platform}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 lg:justify-end">
              <button
                className="inline-flex h-10 items-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                disabled={updateChecking}
                onClick={onCheckForUpdates}
              >
                <RefreshCw size={16} className={updateChecking ? 'animate-spin' : ''} />
                {language === 'ru' ? 'Проверить' : 'Check now'}
              </button>
              {hasUpdate && (
                <button
                  className="theme-primary-button inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold"
                  type="button"
                  onClick={onOpenUpdateDownloadPage}
                >
                  <Download size={16} />
                  {language === 'ru' ? 'Скачать' : 'Download'}
                </button>
              )}
            </div>
          </div>

          <button
            className={`inline-flex h-10 w-fit max-w-full items-center gap-2 rounded-md border px-3 text-sm font-semibold transition ${
              autoCheckUpdates
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
            }`}
            type="button"
            onClick={() => onAutoCheckUpdatesChange(!autoCheckUpdates)}
          >
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${autoCheckUpdates ? 'bg-emerald-500' : 'bg-stone-400'}`} />
            <span className="break-words text-left">
              {autoCheckUpdates
                ? language === 'ru' ? 'Автопроверка при запуске включена' : 'Auto-check on startup is on'
                : language === 'ru' ? 'Автопроверка при запуске выключена' : 'Auto-check on startup is off'}
            </span>
          </button>
        </section>

        <section className="grid gap-4 rounded-md border border-stone-200 bg-white p-4">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              {language === 'ru' ? 'SFTP терминал' : 'SFTP Terminal'}
            </h3>
            <p className="mt-1 text-sm text-stone-500">
              {language === 'ru'
                ? 'Настройки поведения встроенного терминала на странице файлов.'
                : 'Behavior settings for the embedded terminal on the Files page.'}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px] md:items-end">
            <div className="grid gap-1.5">
              <span className="text-sm font-medium text-stone-700">
                {language === 'ru' ? 'Рабочая директория' : 'Working directory'}
              </span>
              <button
                className={`inline-flex h-10 w-fit max-w-full items-center gap-2 rounded-md border px-3 text-sm font-semibold transition ${
                  terminalAutoCwd
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
                }`}
                type="button"
                onClick={() => onTerminalAutoCwdChange(!terminalAutoCwd)}
              >
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${terminalAutoCwd ? 'bg-emerald-500' : 'bg-stone-400'}`} />
                <span className="break-words text-left">
                  {terminalAutoCwd
                    ? language === 'ru' ? 'Следовать за SFTP-папкой' : 'Follow SFTP folder'
                    : language === 'ru' ? 'Не менять папку автоматически' : 'Do not change folder automatically'}
                </span>
              </button>
              <p className="text-xs leading-5 text-stone-500">
                {language === 'ru'
                  ? 'Когда включено, терминал выполняет cd в текущую папку SFTP.'
                  : 'When enabled, the terminal runs cd into the current SFTP folder.'}
              </p>
            </div>

            <label className="grid gap-1.5 text-sm font-medium text-stone-700">
              {language === 'ru' ? 'Размер шрифта' : 'Font size'}
              <input
                className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
                type="number"
                min={11}
                max={18}
                value={terminalFontSize}
                onChange={(event) => onTerminalFontSizeChange(Number(event.target.value))}
              />
            </label>
          </div>
        </section>

        <section className="grid gap-4 rounded-md border border-stone-200 bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-start">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
              <Keyboard size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-stone-900">
                {language === 'ru' ? 'Хоткеи' : 'Keyboard shortcuts'}
              </h3>
              <p className="mt-1 text-sm text-stone-500">
                {language === 'ru'
                  ? 'Кликните в поле и нажмите нужную комбинацию. Буквы записываются английскими независимо от раскладки.'
                  : 'Click a field and press the shortcut. Letter keys are recorded in English regardless of keyboard layout.'}
              </p>
            </div>
            <button
              className="inline-flex h-9 items-center justify-center rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
              type="button"
              onClick={() => onKeyboardShortcutsChange(defaultKeyboardShortcuts)}
            >
              {language === 'ru' ? 'Сбросить' : 'Reset'}
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {shortcutRows.map((row) => (
              <label key={row.key} className="grid gap-1.5 text-sm font-medium text-stone-700">
                {language === 'ru' ? row.ru : row.en}
                <input
                  className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 font-mono text-sm text-slate-950 outline-none transition"
                  value={keyboardShortcuts[row.key]}
                  placeholder={row.hint}
                  readOnly
                  onKeyDown={(event) => captureShortcut(event, row.key)}
                />
              </label>
            ))}
          </div>
        </section>

        <section className="grid gap-4 rounded-md border border-stone-200 bg-[var(--theme-panel-muted)] p-4">
          <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white text-[var(--theme-primary)]">
              <Code2 size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-stone-900">
                {language === 'ru' ? 'Внешнее редактирование SFTP' : 'SFTP External Editing'}
              </h3>
              <p className="mt-1 text-sm text-stone-500">
                {language === 'ru'
                  ? 'Выберите редактор, который будет первым вариантом в меню Open with.'
                  : 'Choose the editor that appears first in the SFTP Open with menu.'}
              </p>
            </div>
          </div>

          <div className="grid max-w-4xl gap-4 xl:grid-cols-[minmax(280px,560px)_180px] xl:items-start">
            <div className="grid gap-1.5 text-sm font-medium text-stone-700">
              <label htmlFor="default-external-editor">
                {language === 'ru' ? 'Редактор по умолчанию' : 'Default editor'}
              </label>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                <input
                  id="default-external-editor"
                  value={externalEditor}
                  onChange={(event) => onExternalEditorChange(event.target.value)}
                  placeholder={language === 'ru' ? 'Zed, Visual Studio Code или путь к приложению' : 'Zed, Visual Studio Code, or app path'}
                  className="theme-focus-ring h-10 min-w-0 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
                />
                <button
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
                  type="button"
                  onClick={onChooseExternalEditor}
                >
                  <FolderOpen size={15} />
                  {language === 'ru' ? 'Выбрать' : 'Choose'}
                </button>
                {externalEditor && (
                  <button
                    className="inline-flex h-10 items-center justify-center rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
                    type="button"
                    onClick={() => onExternalEditorChange('')}
                  >
                    {language === 'ru' ? 'Сбросить' : 'Reset'}
                  </button>
                )}
              </div>
              {externalEditorLabel && externalEditorLabel !== externalEditor && (
                <div className="rounded-md border border-stone-200 bg-white px-3 py-2 text-xs text-stone-600" title={externalEditor}>
                  <span className="font-semibold text-stone-800">{language === 'ru' ? 'Будет показано: ' : 'Shown as: '}</span>
                  {externalEditorLabel}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {['Zed', 'Visual Studio Code'].map((editor) => (
                  <button
                    key={editor}
                    className={`inline-flex h-8 items-center rounded-md border px-2.5 text-xs font-semibold transition ${
                      externalEditor === editor
                        ? 'border-[var(--theme-primary)] bg-[var(--theme-primary-soft)] text-[var(--theme-primary-hover)]'
                        : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
                    }`}
                    type="button"
                    onClick={() => onExternalEditorChange(editor)}
                  >
                    {editor === 'Visual Studio Code' ? 'VS Code' : editor}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-1.5 text-sm font-medium text-stone-700">
              <span>{language === 'ru' ? 'Автозагрузка' : 'Auto-upload'}</span>
              <button
                className={`inline-flex h-10 w-fit min-w-[150px] items-center gap-2 rounded-md border px-3 text-sm font-semibold transition xl:w-full ${
                  externalEditAutoUpload
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
                }`}
                type="button"
                onClick={() => onExternalEditAutoUploadChange(!externalEditAutoUpload)}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${externalEditAutoUpload ? 'bg-emerald-500' : 'bg-stone-400'}`} />
                {externalEditAutoUpload
                  ? language === 'ru' ? 'Включена' : 'On'
                  : language === 'ru' ? 'Выключена' : 'Off'}
              </button>
            </div>
          </div>

          <p className="max-w-4xl text-xs leading-5 text-stone-500">
            {language === 'ru'
              ? 'Если включено, измененный внешний файл автоматически загрузится на сервер после закрытия редактора. Если выключено, используйте Upload во внешних сессиях.'
              : 'When enabled, changed external files upload after the editor closes. When disabled, use Upload in the external sessions list.'}
          </p>
        </section>

        <section className="grid gap-3 rounded-md border border-stone-200 bg-white p-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
              <Palette size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-stone-900">
                {language === 'ru' ? 'Цветовая схема' : 'Color scheme'}
              </h3>
              <p className="mt-1 text-sm text-stone-500">
                {language === 'ru'
                  ? 'Выберите готовый вариант или Custom, чтобы применить свою палитру.'
                  : 'Choose a preset or Custom to apply your own palette.'}
              </p>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {themeChoices.map((preset) => (
              <button
                key={preset.id}
                className={`grid gap-2 rounded-md border p-3 text-left transition ${
                  themeId === preset.id
                    ? 'border-[var(--theme-primary)] bg-[var(--theme-primary-soft)]'
                    : 'border-stone-200 bg-white hover:bg-stone-50'
                }`}
                type="button"
                onClick={() => onThemeChange(preset.id)}
              >
                <span className="text-sm font-semibold text-stone-900">{preset.name}</span>
                <span className="flex gap-1.5">
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: preset.colors.shellBg }} />
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: preset.colors.primary }} />
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: preset.colors.primarySoft }} />
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: preset.colors.appBg }} />
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="grid gap-3 rounded-md border border-stone-200 bg-[var(--theme-panel-muted)] p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">
                {language === 'ru' ? 'Пользовательская палитра' : 'Custom palette'}
              </h3>
              <p className="mt-1 text-sm text-stone-500">
                {language === 'ru'
                  ? 'Здесь настраиваются цвета для схемы Custom. Они применятся, когда выбрана схема Custom.'
                  : 'These colors are saved for the Custom scheme and apply when Custom is selected.'}
              </p>
            </div>
            <button
              className="inline-flex h-9 items-center justify-center rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
              type="button"
              onClick={() => onCustomThemeChange(themePresets[0].colors)}
            >
              {language === 'ru' ? 'Сбросить' : 'Reset'}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {editableColorFields.map((field) => (
              <label key={field.key} className="grid gap-1.5 text-sm font-medium text-stone-700">
                {language === 'ru' ? field.ru : field.en}
                <span className="grid grid-cols-[44px_minmax(0,1fr)] gap-2">
                  <input
                    value={customTheme[field.key]}
                    onChange={(event) => setCustomColor(field.key, event.target.value)}
                    type="color"
                    className="h-10 w-11 rounded-md border border-stone-300 bg-white p-1"
                  />
                  <input
                    value={customTheme[field.key]}
                    onChange={(event) => setCustomColor(field.key, event.target.value)}
                    className="theme-focus-ring h-10 min-w-0 rounded-md border border-stone-300 bg-white px-3 font-mono text-xs text-slate-950 outline-none transition"
                  />
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="grid gap-4 rounded-md border border-red-200 bg-red-50 p-4">
          <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-start">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white text-red-700">
              <Trash2 size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-red-900">
                {language === 'ru' ? 'Очистка данных приложения' : 'Clear app data'}
              </h3>
              <p className="mt-1 text-sm leading-5 text-red-800">
                {language === 'ru'
                  ? 'Удаляет сохраненные серверы, туннели, историю, настройки и локальное состояние интерфейса на этом компьютере. Приватные SSH-ключи из ~/.ssh не удаляются.'
                  : 'Deletes saved servers, tunnels, history, settings, and local UI state on this computer. Private SSH keys in ~/.ssh are not removed.'}
              </p>
            </div>
            <button
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-red-300 bg-white px-3 text-sm font-semibold text-red-700 transition hover:bg-red-100"
              type="button"
              onClick={onClearLocalAppData}
            >
              <Trash2 size={16} />
              {language === 'ru' ? 'Очистить данные' : 'Clear data'}
            </button>
          </div>
        </section>
      </div>
    </section>
    </aside>
  )
}
