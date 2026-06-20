export const normalizeRemotePath = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) {
    return '.'
  }

  const absolute = trimmed.startsWith('/')
  const parts = trimmed.split('/').filter(Boolean)
  const stack: string[] = []

  for (const part of parts) {
    if (part === '.') {
      continue
    }
    if (part === '..') {
      stack.pop()
      continue
    }
    stack.push(part)
  }

  const normalized = stack.join('/')
  if (absolute) {
    return `/${normalized}` || '/'
  }

  return normalized || '.'
}

export const joinRemotePath = (base: string, name: string) => {
  if (!base || base === '.') {
    return name
  }
  if (base === '/') {
    return `/${name}`
  }
  return `${base.replace(/\/+$/, '')}/${name}`
}

export const shellQuoteRemotePath = (value: string) => {
  const normalized = normalizeRemotePath(value)
  if (normalized === '.') {
    return ''
  }

  return `'${normalized.replace(/'/g, `'\\''`)}'`
}

export const parentRemotePath = (value: string) => {
  const normalized = normalizeRemotePath(value)
  if (normalized === '.' || normalized === '/') {
    return normalized
  }

  const parts = normalized.split('/').filter(Boolean)
  parts.pop()

  if (normalized.startsWith('/')) {
    return parts.length > 0 ? `/${parts.join('/')}` : '/'
  }

  return parts.length > 0 ? parts.join('/') : '.'
}

export const baseRemoteName = (value: string) => {
  const parts = value.split('/').filter(Boolean)
  return parts[parts.length - 1] || value || '.'
}

export const remotePathBreadcrumbs = (value: string) => {
  const normalized = normalizeRemotePath(value)
  if (normalized === '.') {
    return [{ label: '.', path: '.' }]
  }
  if (normalized === '/') {
    return [{ label: '/', path: '/' }]
  }

  const absolute = normalized.startsWith('/')
  const parts = normalized.split('/').filter(Boolean)
  const breadcrumbs = absolute ? [{ label: '/', path: '/' }] : [{ label: '.', path: '.' }]
  let currentPath = absolute ? '' : '.'

  for (const part of parts) {
    if (absolute) {
      currentPath = `${currentPath}/${part}`
    } else {
      currentPath = currentPath === '.' ? part : `${currentPath}/${part}`
    }
    breadcrumbs.push({ label: part, path: currentPath || '/' })
  }

  return breadcrumbs
}

export const formatFileSize = (size: number) => {
  if (size < 1024) {
    return `${size} B`
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`
  }
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}
