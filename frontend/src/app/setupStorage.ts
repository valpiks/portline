export const setupStorageKey = 'portline.onboarding.completed'
const legacySetupStorageKey = 'sshclient.onboarding.completed'

export const getInitialSetupCompleted = () => {
  if (typeof window === 'undefined') {
    return true
  }

  return window.localStorage.getItem(setupStorageKey) === 'true' || window.localStorage.getItem(legacySetupStorageKey) === 'true'
}

export const markSetupCompleted = () => {
  window.localStorage.setItem(setupStorageKey, 'true')
}
