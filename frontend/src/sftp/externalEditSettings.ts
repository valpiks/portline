export const externalEditorStorageKey = 'portline.sftp.externalEditor'
const legacyExternalEditorStorageKey = 'sshclient.sftp.externalEditor'

const readStorage = (key: string) => {
  if (typeof localStorage === 'undefined') {
    return ''
  }

  return localStorage.getItem(key) ?? ''
}

const writeStorage = (key: string, value: string) => {
  if (typeof localStorage === 'undefined') {
    return
  }

  localStorage.setItem(key, value)
}

export const getStoredExternalEditor = () => readStorage(externalEditorStorageKey) || readStorage(legacyExternalEditorStorageKey)

export const setStoredExternalEditor = (editor: string) => {
  writeStorage(externalEditorStorageKey, editor)
}
