import { type KeyboardEvent as ReactKeyboardEvent } from 'react'

export type KeyboardShortcuts = {
  commandPalette: string
  saveFile: string
  closeTerminal: string
  exitFullscreen: string
}

export const defaultKeyboardShortcuts: KeyboardShortcuts = {
  commandPalette: 'Cmd+K',
  saveFile: 'Cmd+S',
  closeTerminal: 'Escape',
  exitFullscreen: 'Escape',
}

const keyFromCode = (code: string, fallback: string) => {
  if (code.startsWith('Key') && code.length === 4) {
    return code.slice(3).toUpperCase()
  }
  if (code.startsWith('Digit') && code.length === 6) {
    return code.slice(5)
  }
  if (code.startsWith('Numpad') && code.length > 6) {
    return `Numpad${code.slice(6)}`
  }

  const namedKeys: Record<string, string> = {
    Backquote: 'Backquote',
    Backslash: 'Backslash',
    Backspace: 'Backspace',
    BracketLeft: 'BracketLeft',
    BracketRight: 'BracketRight',
    Comma: 'Comma',
    Delete: 'Delete',
    End: 'End',
    Enter: 'Enter',
    Equal: 'Equal',
    Escape: 'Escape',
    Home: 'Home',
    Insert: 'Insert',
    Minus: 'Minus',
    PageDown: 'PageDown',
    PageUp: 'PageUp',
    Period: 'Period',
    Quote: 'Quote',
    Semicolon: 'Semicolon',
    Slash: 'Slash',
    Space: 'Space',
    Tab: 'Tab',
  }

  if (code.startsWith('Arrow')) {
    return code
  }

  return namedKeys[code] ?? (fallback.length === 1 ? fallback.toUpperCase() : fallback)
}

const eventKeyName = (event: KeyboardEvent | ReactKeyboardEvent) =>
  keyFromCode(event.code, event.key === ' ' ? 'Space' : event.key)

export const normalizeShortcut = (value: string, fallback: string) => {
  const parts = value
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean)

  if (parts.length === 0) {
    return fallback
  }

  const key = parts[parts.length - 1]
  const modifiers = new Set(parts.slice(0, -1).map((part) => part.toLowerCase()))
  const normalizedModifiers = [
    modifiers.has('mod') || modifiers.has('cmdorctrl') || modifiers.has('cmd') || modifiers.has('meta') || modifiers.has('command') ? 'Cmd' : '',
    modifiers.has('ctrl') || modifiers.has('control') ? 'Ctrl' : '',
    modifiers.has('alt') || modifiers.has('option') ? 'Alt' : '',
    modifiers.has('shift') ? 'Shift' : '',
  ].filter(Boolean)

  const normalizedKey = key.length === 1 ? key.toUpperCase() : key[0].toUpperCase() + key.slice(1).toLowerCase()
  return [...normalizedModifiers, normalizedKey].join('+')
}

export const normalizeKeyboardShortcuts = (shortcuts?: Partial<KeyboardShortcuts> | null): KeyboardShortcuts => ({
  commandPalette: normalizeShortcut(shortcuts?.commandPalette ?? '', defaultKeyboardShortcuts.commandPalette),
  saveFile: normalizeShortcut(shortcuts?.saveFile ?? '', defaultKeyboardShortcuts.saveFile),
  closeTerminal: normalizeShortcut(shortcuts?.closeTerminal ?? '', defaultKeyboardShortcuts.closeTerminal),
  exitFullscreen: normalizeShortcut(shortcuts?.exitFullscreen ?? '', defaultKeyboardShortcuts.exitFullscreen),
})

export const formatShortcut = (shortcut: string) => normalizeShortcut(shortcut, shortcut).replace(/\bMod\b/g, 'Cmd')

export const shortcutToCodeMirrorKey = (shortcut: string) => normalizeShortcut(shortcut, shortcut).replace(/\bCmd\b/g, 'Mod')

export const shortcutFromKeyboardEvent = (event: KeyboardEvent | ReactKeyboardEvent) => {
  const key = eventKeyName(event)
  const modifiers = [
    event.ctrlKey ? 'Ctrl' : '',
    event.metaKey ? 'Cmd' : '',
    event.altKey ? 'Alt' : '',
    event.shiftKey ? 'Shift' : '',
  ].filter(Boolean)
  const normalizedKey = key.length === 1 ? key.toUpperCase() : key[0].toUpperCase() + key.slice(1).toLowerCase()
  return [...modifiers, normalizedKey].join('+')
}

export const matchesShortcut = (event: KeyboardEvent, shortcut: string) => {
  const normalized = normalizeShortcut(shortcut, '')
  if (!normalized) {
    return false
  }

  const parts = normalized.split('+')
  const key = parts[parts.length - 1].toLowerCase()
  const modifiers = new Set(parts.slice(0, -1))
  const primaryPressed = event.metaKey || event.ctrlKey
  const usesCmd = modifiers.has('Cmd')

  if (usesCmd !== primaryPressed) return false
  if (!usesCmd && modifiers.has('Ctrl') !== event.ctrlKey) return false
  if (modifiers.has('Alt') !== event.altKey) return false
  if (modifiers.has('Shift') !== event.shiftKey) return false

  const eventKey = eventKeyName(event).toLowerCase()
  return eventKey === key
}
