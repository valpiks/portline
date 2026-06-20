const stripExtension = (value: string, extension: string) =>
  value.toLowerCase().endsWith(extension) ? value.slice(0, -extension.length) : value

export const formatExternalEditorLabel = (editor: string) => {
  const trimmed = editor.trim()
  if (!trimmed) {
    return ''
  }

  if (!trimmed.includes('/') && !trimmed.includes('\\')) {
    return trimmed === 'Visual Studio Code' ? 'VS Code' : trimmed
  }

  const normalized = trimmed.replaceAll('\\', '/')
  const appIndex = normalized.toLowerCase().indexOf('.app/')
  if (normalized.toLowerCase().endsWith('.app') || appIndex >= 0) {
    const appPath = appIndex >= 0 ? normalized.slice(0, appIndex + 4) : normalized
    const appName = appPath.split('/').filter(Boolean).pop() ?? trimmed
    return stripExtension(appName, '.app')
  }

  const fileName = normalized.split('/').filter(Boolean).pop() ?? trimmed
  return stripExtension(fileName, '.exe')
}
