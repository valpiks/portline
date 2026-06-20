export type ThemePresetId = 'plain' | 'ocean' | 'graphite' | 'violet' | 'amber' | 'custom'

export type ThemeColors = {
  appBg: string
  shellBg: string
  shellText: string
  primary: string
  primaryHover: string
  primarySoft: string
  primaryText: string
  panel: string
  panelMuted: string
  focus: string
  scrollbarThumb: string
  scrollbarThumbHover: string
  scrollbarTrack: string
}

export type ThemePreset = {
  id: ThemePresetId
  name: string
  colors: ThemeColors
}

export const themeStorageKey = 'portline.theme'
export const customThemeStorageKey = 'portline.theme.custom'
const legacyThemeStorageKey = 'sshclient.theme'
const legacyCustomThemeStorageKey = 'sshclient.theme.custom'

export const themePresets: ThemePreset[] = [
  {
    id: 'plain',
    name: 'Plain',
    colors: {
      appBg: '#eef2f1',
      shellBg: '#19211f',
      shellText: '#ffffff',
      primary: '#216b59',
      primaryHover: '#185444',
      primarySoft: '#dff4ec',
      primaryText: '#ffffff',
      panel: '#ffffff',
      panelMuted: '#fbfaf7',
      focus: '#d5efe7',
      scrollbarThumb: '#9fb8af',
      scrollbarThumbHover: '#7fa398',
      scrollbarTrack: '#e9eeec',
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    colors: {
      appBg: '#edf5f7',
      shellBg: '#102630',
      shellText: '#ffffff',
      primary: '#256f83',
      primaryHover: '#1d5666',
      primarySoft: '#dff1f5',
      primaryText: '#ffffff',
      panel: '#ffffff',
      panelMuted: '#f6fbfc',
      focus: '#cdebf2',
      scrollbarThumb: '#8cb4bf',
      scrollbarThumbHover: '#6f9faa',
      scrollbarTrack: '#e6f0f2',
    },
  },
  {
    id: 'graphite',
    name: 'Graphite',
    colors: {
      appBg: '#f0f1f1',
      shellBg: '#1f2428',
      shellText: '#ffffff',
      primary: '#4b6670',
      primaryHover: '#394f57',
      primarySoft: '#e5ecef',
      primaryText: '#ffffff',
      panel: '#ffffff',
      panelMuted: '#f7f7f6',
      focus: '#dce5e8',
      scrollbarThumb: '#9ba8ad',
      scrollbarThumbHover: '#7f9097',
      scrollbarTrack: '#e7ebec',
    },
  },
  {
    id: 'violet',
    name: 'Violet',
    colors: {
      appBg: '#f3f1f7',
      shellBg: '#241f33',
      shellText: '#ffffff',
      primary: '#6654a3',
      primaryHover: '#514384',
      primarySoft: '#ebe6fb',
      primaryText: '#ffffff',
      panel: '#ffffff',
      panelMuted: '#fbf9ff',
      focus: '#e2d9fb',
      scrollbarThumb: '#afa5c9',
      scrollbarThumbHover: '#9589b7',
      scrollbarTrack: '#ebe8f2',
    },
  },
  {
    id: 'amber',
    name: 'Amber',
    colors: {
      appBg: '#f4f1ec',
      shellBg: '#2b241b',
      shellText: '#ffffff',
      primary: '#8a5d24',
      primaryHover: '#6d481b',
      primarySoft: '#f4eadb',
      primaryText: '#ffffff',
      panel: '#ffffff',
      panelMuted: '#fcfaf6',
      focus: '#edd9b9',
      scrollbarThumb: '#b9a78c',
      scrollbarThumbHover: '#9d8868',
      scrollbarTrack: '#ede7dd',
    },
  },
]

const cssVariableNames: Record<keyof ThemeColors, string> = {
  appBg: '--theme-app-bg',
  shellBg: '--theme-shell-bg',
  shellText: '--theme-shell-text',
  primary: '--theme-primary',
  primaryHover: '--theme-primary-hover',
  primarySoft: '--theme-primary-soft',
  primaryText: '--theme-primary-text',
  panel: '--theme-panel',
  panelMuted: '--theme-panel-muted',
  focus: '--theme-focus',
  scrollbarThumb: '--theme-scrollbar-thumb',
  scrollbarThumbHover: '--theme-scrollbar-thumb-hover',
  scrollbarTrack: '--theme-scrollbar-track',
}

export const getThemePreset = (id: string | null) => themePresets.find((preset) => preset.id === id) ?? themePresets[0]

export const isThemePresetId = (value: string): value is ThemePresetId =>
  value === 'plain' || value === 'ocean' || value === 'graphite' || value === 'violet' || value === 'amber' || value === 'custom'

export const getStoredThemeId = (): ThemePresetId => {
  if (typeof window === 'undefined') {
    return 'plain'
  }

  const value = window.localStorage.getItem(themeStorageKey) ?? window.localStorage.getItem(legacyThemeStorageKey)
  return value && isThemePresetId(value) ? value : 'plain'
}

export const setStoredThemeId = (themeId: ThemePresetId) => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(themeStorageKey, themeId)
}

export const getStoredCustomTheme = (): ThemeColors | null => {
  if (typeof window === 'undefined') {
    return null
  }

  const raw = window.localStorage.getItem(customThemeStorageKey) ?? window.localStorage.getItem(legacyCustomThemeStorageKey)
  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as ThemeColors
  } catch {
    return null
  }
}

export const setStoredCustomTheme = (colors: ThemeColors) => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(customThemeStorageKey, JSON.stringify(colors))
}

export const normalizeThemeColors = (colors: Partial<ThemeColors> | null | undefined): ThemeColors => {
  const defaults = themePresets[0].colors

  return {
    appBg: colors?.appBg || defaults.appBg,
    shellBg: colors?.shellBg || defaults.shellBg,
    shellText: colors?.shellText || defaults.shellText,
    primary: colors?.primary || defaults.primary,
    primaryHover: colors?.primaryHover || defaults.primaryHover,
    primarySoft: colors?.primarySoft || defaults.primarySoft,
    primaryText: colors?.primaryText || defaults.primaryText,
    panel: colors?.panel || defaults.panel,
    panelMuted: colors?.panelMuted || defaults.panelMuted,
    focus: colors?.focus || defaults.focus,
    scrollbarThumb: colors?.scrollbarThumb || defaults.scrollbarThumb,
    scrollbarThumbHover: colors?.scrollbarThumbHover || defaults.scrollbarThumbHover,
    scrollbarTrack: colors?.scrollbarTrack || defaults.scrollbarTrack,
  }
}

export const applyThemeColors = (colors: ThemeColors) => {
  const root = document.documentElement
  const normalized = normalizeThemeColors(colors)

  Object.entries(cssVariableNames).forEach(([key, cssVariable]) => {
    root.style.setProperty(cssVariable, normalized[key as keyof ThemeColors])
  })
}

export const applyThemeById = (themeId: ThemePresetId) => {
  const fallback = getThemePreset(themeId)
  const colors = themeId === 'custom' ? getStoredCustomTheme() ?? fallback.colors : fallback.colors

  applyThemeColors(colors)
}

export const getThemeColors = (themeId: ThemePresetId, customTheme: ThemeColors | null) => {
  if (themeId === 'custom') {
    return normalizeThemeColors(customTheme ?? getStoredCustomTheme())
  }

  return getThemePreset(themeId).colors
}
