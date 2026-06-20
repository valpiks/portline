import { Language, TranslationKey, translations } from './translations'

export const languageStorageKey = 'portline.language'
const legacyLanguageStorageKey = 'sshclient.language'

export function getStoredLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en'
  }

  const language = window.localStorage.getItem(languageStorageKey) ?? window.localStorage.getItem(legacyLanguageStorageKey)

  return language === 'ru' || language === 'en' ? language : 'en'
}

export function setStoredLanguage(language: Language) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(languageStorageKey, language)
}

export function createTranslator(language: Language) {
  return (key: TranslationKey) => translations[language][key] ?? key
}
