import { SettingsPanel } from '../SettingsPanel'
import { PageHeader } from '../layout/PageHeader'
import { Language, Translator } from '../../i18n/translations'
import { ThemeColors, ThemePresetId } from '../../theme/theme'
import { main } from '../../../wailsjs/go/models'
import { KeyboardShortcuts } from '../../app/keyboardShortcuts'

type SettingsPageProps = {
  autoCheckUpdates: boolean
  customTheme: ThemeColors
  externalEditAutoUpload: boolean
  externalEditor: string
  keyboardShortcuts: KeyboardShortcuts
  language: Language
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
  onClearLocalAppData: () => void
  onOpenUpdateDownloadPage: () => void
  onRestartSetup: () => void
  onTerminalAutoCwdChange: (enabled: boolean) => void
  onTerminalFontSizeChange: (fontSize: number) => void
  onThemeChange: (themeId: ThemePresetId) => void
  t: Translator
}

export function SettingsPage({
  autoCheckUpdates,
  customTheme,
  externalEditAutoUpload,
  externalEditor,
  keyboardShortcuts,
  language,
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
  onClearLocalAppData,
  onOpenUpdateDownloadPage,
  onRestartSetup,
  onTerminalAutoCwdChange,
  onTerminalFontSizeChange,
  onThemeChange,
  t,
}: SettingsPageProps) {
  return (
    <div className="grid min-w-0 gap-5">
      <PageHeader
        title={language === 'ru' ? 'Настройки' : 'Settings'}
        subtitle={
          language === 'ru'
            ? 'Общие настройки интерфейса приложения.'
            : 'General application interface preferences.'
        }
      />
      <SettingsPanel
        autoCheckUpdates={autoCheckUpdates}
        customTheme={customTheme}
        externalEditAutoUpload={externalEditAutoUpload}
        externalEditor={externalEditor}
        keyboardShortcuts={keyboardShortcuts}
        language={language}
        terminalAutoCwd={terminalAutoCwd}
        terminalFontSize={terminalFontSize}
        themeId={themeId}
        updateChecked={updateChecked}
        updateChecking={updateChecking}
        updateError={updateError}
        updateInfo={updateInfo}
        currentAppVersion={currentAppVersion}
        onAutoCheckUpdatesChange={onAutoCheckUpdatesChange}
        onCheckForUpdates={onCheckForUpdates}
        onCustomThemeChange={onCustomThemeChange}
        onExternalEditAutoUploadChange={onExternalEditAutoUploadChange}
        onExternalEditorChange={onExternalEditorChange}
        onChooseExternalEditor={onChooseExternalEditor}
        onLanguageChange={onLanguageChange}
        onKeyboardShortcutsChange={onKeyboardShortcutsChange}
        onClearLocalAppData={onClearLocalAppData}
        onOpenUpdateDownloadPage={onOpenUpdateDownloadPage}
        onRestartOnboarding={onRestartSetup}
        onTerminalAutoCwdChange={onTerminalAutoCwdChange}
        onTerminalFontSizeChange={onTerminalFontSizeChange}
        onThemeChange={onThemeChange}
        t={t}
      />
    </div>
  )
}
