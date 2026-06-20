import { useEffect } from 'react'
import { GetSettings } from '../../wailsjs/go/main/App'
import { main } from '../../wailsjs/go/models'
import { EventsOn } from '../../wailsjs/runtime/runtime'
import { AppPage } from '../components/layout/AppShell'
import { Language } from '../i18n/translations'
import { setStoredLanguage } from '../i18n/useI18n'
import {
  applyThemeColors,
  getThemeColors,
  isThemePresetId,
  normalizeThemeColors,
  setStoredCustomTheme,
  setStoredThemeId,
  ThemeColors,
  ThemePresetId,
} from '../theme/theme'
import { KeyboardShortcuts, normalizeKeyboardShortcuts } from './keyboardShortcuts'

type UseAppBootstrapInput = {
  customTheme: ThemeColors
  loadActiveServiceTunnels: () => Promise<void>
  loadServiceHealthStatuses: () => Promise<void>
  loadAgentKeys: () => Promise<void>
  loadDiscoveredKeys: () => Promise<void>
  loadServers: () => Promise<void>
  loadSSHKeys: () => Promise<void>
  navigateToPage: (page: AppPage) => void
  setCustomTheme: (colors: ThemeColors) => void
  setError: (error: string) => void
  setExternalEditAutoUpload: (enabled: boolean) => void
  setExternalEditor: (editor: string) => void
  setLanguage: (language: Language) => void
  setAutoCheckUpdates: (enabled: boolean) => void
  setSettingsLoaded: (loaded: boolean) => void
  setTerminalAutoCwd: (enabled: boolean) => void
  setTerminalFontSize: (fontSize: number) => void
  setKeyboardShortcuts: (shortcuts: KeyboardShortcuts) => void
  setThemeId: (themeId: ThemePresetId) => void
  themeId: ThemePresetId
}

export function useAppBootstrap({
  customTheme,
  loadActiveServiceTunnels,
  loadServiceHealthStatuses,
  loadAgentKeys,
  loadDiscoveredKeys,
  loadServers,
  loadSSHKeys,
  navigateToPage,
  setCustomTheme,
  setError,
  setExternalEditAutoUpload,
  setExternalEditor,
  setLanguage,
  setAutoCheckUpdates,
  setSettingsLoaded,
  setTerminalAutoCwd,
  setTerminalFontSize,
  setKeyboardShortcuts,
  setThemeId,
  themeId,
}: UseAppBootstrapInput) {
  useEffect(() => {
    const unsubscribeLanguageChanged = EventsOn('settings:language-changed', (nextLanguage) => {
      if (nextLanguage === 'ru' || nextLanguage === 'en') {
        setLanguage(nextLanguage)
        setStoredLanguage(nextLanguage)
      }
    })
    const unsubscribeOpenSettings = EventsOn('settings:open-settings', () => {
      navigateToPage('settings')
    })
    const unsubscribeThemeChanged = EventsOn('settings:theme-changed', (nextTheme) => {
      if (typeof nextTheme === 'string' && isThemePresetId(nextTheme)) {
        GetSettings()
          .then((settings: main.AppSettings) => {
            const nextCustomTheme = normalizeThemeColors(settings.customTheme)
            setCustomTheme(nextCustomTheme)
            setThemeId(nextTheme)
            setStoredThemeId(nextTheme)
            setStoredCustomTheme(nextCustomTheme)
            applyThemeColors(getThemeColors(nextTheme, nextCustomTheme))
          })
          .catch(() => {
            setThemeId(nextTheme)
            setStoredThemeId(nextTheme)
            applyThemeColors(getThemeColors(nextTheme, null))
          })
      }
    })

    GetSettings()
      .then((settings: main.AppSettings) => {
        const nextLanguage = settings.language === 'ru' || settings.language === 'en' ? settings.language : null
        const nextThemeId = settings.theme && isThemePresetId(settings.theme) ? settings.theme : themeId
        const nextCustomTheme = normalizeThemeColors(settings.customTheme || customTheme)

        if (nextLanguage) {
          setLanguage(nextLanguage)
          setStoredLanguage(nextLanguage)
        }

        setThemeId(nextThemeId)
        setCustomTheme(nextCustomTheme)
        setExternalEditor(settings.defaultExternalEditor ?? '')
        setExternalEditAutoUpload(settings.externalEditAutoUpload !== false)
        setAutoCheckUpdates(settings.autoCheckUpdates !== false)
        setTerminalAutoCwd(settings.terminalAutoCwd !== false)
        setTerminalFontSize(settings.terminalFontSize || 13)
        setKeyboardShortcuts(normalizeKeyboardShortcuts(settings.keyboardShortcuts))
        setStoredThemeId(nextThemeId)
        setStoredCustomTheme(nextCustomTheme)
        applyThemeColors(getThemeColors(nextThemeId, nextCustomTheme))
      })
      .catch(() => applyThemeColors(getThemeColors(themeId, normalizeThemeColors(customTheme))))
      .finally(() => setSettingsLoaded(true))
    loadServers().catch((err) => setError(String(err)))
    loadSSHKeys().catch((err) => setError(String(err)))
    loadAgentKeys().catch((err) => setError(String(err)))
    loadDiscoveredKeys().catch((err) => setError(String(err)))
    loadActiveServiceTunnels().catch((err) => setError(String(err)))
    loadServiceHealthStatuses().catch((err) => setError(String(err)))

    return () => {
      unsubscribeLanguageChanged()
      unsubscribeOpenSettings()
      unsubscribeThemeChanged()
    }
  }, [])
}
