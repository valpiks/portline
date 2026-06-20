import { ChevronDown, Code2, ExternalLink, FolderOpen, Loader2, RotateCcw, UploadCloud, X } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CloseExternalEditSession,
  DiscardExternalEditSession,
  ListExternalEditSessions,
  OpenSFTPFileExternal,
  ReadSFTPFile,
  RevealExternalEditLocalFile,
  SelectExternalEditorApp,
  SFTPDownloadFile,
  SFTPList,
  SFTPMkdir,
  SFTPRemove,
  SFTPRename,
  SFTPSelectLocalFileAndUpload,
  SFTPUploadFile,
  SFTPWriteFile,
  UploadExternalEditSession,
} from '../../../wailsjs/go/main/App'
import { database, main } from '../../../wailsjs/go/models'
import { WindowFullscreen, WindowUnfullscreen } from '../../../wailsjs/runtime/runtime'
import { Language } from '../../i18n/translations'
import { setStoredExternalEditor } from '../../sftp/externalEditSettings'
import { formatExternalEditorLabel } from '../../sftp/externalEditorLabel'
import { baseRemoteName, joinRemotePath, normalizeRemotePath, parentRemotePath } from '../../sftp/path'
import { OpenRemoteFile, SFTPEntry, SFTPLabels, sftpLabelsByLanguage } from '../../sftp/types'
import { SFTPEditorTabs } from './SFTPEditorTabs'
import { SFTPFileBrowser } from './SFTPFileBrowser'
import { SFTPTerminalPanel, DEFAULT_TERMINAL_HEIGHT } from './SFTPTerminalPanel'
import { SFTPToolbar } from './SFTPToolbar'
import { useExclusiveDropdown } from '../common/useExclusiveDropdown'
import { KeyboardShortcuts, matchesShortcut } from '../../app/keyboardShortcuts'

const macEditorPresets = ['Zed', 'Visual Studio Code']
const maxRecentFolders = 6
const minEditorHeightWithTerminal = 240

const readFileAsBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result ?? '')
      resolve(result.includes(',') ? result.split(',')[1] : result)
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

const formatSFTPError = (err: unknown) => {
  const message = String(err || '')
    .replace(/^Error:\s*/i, '')
    .replace(/^.*?:\s*remote file already exists$/i, 'remote file already exists')
  return message || 'Unknown SFTP error'
}

type SFTPWorkspaceProps = {
  autoUploadEnabled: boolean
  defaultEditorPath: string
  keyboardShortcuts: KeyboardShortcuts
  initialTerminalOpen?: boolean
  server: database.Server
  language: Language
  terminalAutoCwd: boolean
  terminalFontSize: number
  onClose: () => void
  onTerminalOpened?: () => void
}

export function SFTPWorkspace({
  autoUploadEnabled,
  defaultEditorPath,
  keyboardShortcuts,
  initialTerminalOpen = false,
  server,
  language,
  terminalAutoCwd,
  terminalFontSize,
  onClose,
  onTerminalOpened,
}: SFTPWorkspaceProps) {
  const labels = sftpLabelsByLanguage[language]
  const fullscreenLabel = language === 'ru' ? 'На весь экран' : 'Fullscreen'
  const exitFullscreenLabel = language === 'ru' ? 'Выйти из полноэкранного режима' : 'Exit fullscreen'
  const isMac = typeof navigator !== 'undefined' && navigator.platform.toLowerCase().includes('mac')
  const [currentPath, setCurrentPath] = useState('.')
  const [recentPaths, setRecentPaths] = useState<string[]>([])
  const [entries, setEntries] = useState<SFTPEntry[]>([])
  const [openFiles, setOpenFiles] = useState<OpenRemoteFile[]>([])
  const [activeFilePath, setActiveFilePath] = useState('')
  const [externalSessions, setExternalSessions] = useState<main.ExternalEditSession[]>([])
  const externalSessionsRef = useRef<main.ExternalEditSession[]>([])
  const [externalSessionActions, setExternalSessionActions] = useState<Record<string, string>>({})
  const [selectedEditorPath, setSelectedEditorPath] = useState(defaultEditorPath)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [terminalOpen, setTerminalOpen] = useState(initialTerminalOpen)
  const [terminalHeight, setTerminalHeight] = useState(() => {
    const stored = Number(localStorage.getItem('portline.sftp.terminalHeight'))
    return Number.isFinite(stored) && stored >= 160 ? stored : DEFAULT_TERMINAL_HEIGHT
  })
  const [terminalMaxHeight, setTerminalMaxHeight] = useState(DEFAULT_TERMINAL_HEIGHT)
  const editorColumnRef = useRef<HTMLDivElement | null>(null)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string
    description: string
    confirmLabel?: string
    danger?: boolean
    onConfirm: () => void | Promise<void>
  } | null>(null)
  const [promptDialog, setPromptDialog] = useState<{
    title: string
    label: string
    initialValue?: string
    confirmLabel: string
    onConfirm: (value: string) => void | Promise<void>
  } | null>(null)

  const selectedDownloadPath = activeFilePath
  const selectedExternalPath = activeFilePath

  const recentStorageKey = useMemo(() => `portline.sftp.recentFolders.${server.id}`, [server.id])
  const quickPaths = useMemo(() => {
    const paths = ['.', '/', `/home/${server.username}`, '/home', '/var/www', '/etc', '/tmp']
    return Array.from(new Set(paths.filter(Boolean)))
  }, [server.username])

  const rememberRecentPath = (path: string) => {
    const normalized = normalizeRemotePath(path)
    if (normalized === '.' || normalized === '/') {
      return
    }
    setRecentPaths((prev) => {
      const next = [normalized, ...prev.filter((item) => item !== normalized && item !== '.' && item !== '/')].slice(0, maxRecentFolders)
      localStorage.setItem(recentStorageKey, JSON.stringify(next))
      return next
    })
  }

  const loadExternalSessions = async () => {
    const result = (await ListExternalEditSessions()) ?? []
    const nextSessions = result.filter((session) => session.serverId === server.id)
    const closedSessions = externalSessionsRef.current.filter(
      (previous) => !nextSessions.some((session) => session.id === previous.id),
    )

    setExternalSessions(nextSessions)
    externalSessionsRef.current = nextSessions

    await Promise.all(closedSessions.map((session) => refreshOpenFileFromRemote(session.remotePath)))
    if (closedSessions.some((session) => session.dirty)) {
      setStatus(labels.autoUploaded)
      await loadDirectory(currentPath, false)
    }
  }

  const loadDirectory = async (path: string, clearStatus = true) => {
    const normalized = normalizeRemotePath(path)
    setLoading(true)
    setError('')
    if (clearStatus) {
      setStatus('')
    }

    try {
      const result = (await SFTPList(server.id, normalized)) ?? []
      setCurrentPath(normalized)
      setEntries(result)
      rememberRecentPath(normalized)
    } catch (err) {
      setError(formatSFTPError(err))
    } finally {
      setLoading(false)
    }
  }

  const openFile = async (entry: SFTPEntry) => {
    if (entry.isDir) {
      await loadDirectory(entry.path)
      return
    }

    const existing = openFiles.find((file) => file.path === entry.path)
    if (existing) {
      setActiveFilePath(existing.path)
      return
    }

    setError('')

    try {
      const result = await ReadSFTPFile(server.id, entry.path)
      const file: OpenRemoteFile = {
        path: result.path,
        name: baseRemoteName(result.path),
        content: result.content,
        savedContent: result.content,
        size: result.size,
        isSaving: false,
      }
      setOpenFiles((prev) => [...prev, file])
      setActiveFilePath(file.path)
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const saveFile = useCallback(async (filePath: string) => {
    const file = openFiles.find((item) => item.path === filePath)
    if (!file) {
      return
    }

    setError('')
    setOpenFiles((prev) => prev.map((item) => (item.path === filePath ? { ...item, isSaving: true } : item)))

    try {
      await SFTPWriteFile({
        serverId: server.id,
        path: file.path,
        content: file.content,
        backup: false,
      })
      setOpenFiles((prev) =>
        prev.map((item) =>
          item.path === filePath
            ? {
              ...item,
              savedContent: item.content,
              isSaving: false,
            }
            : item,
        ),
      )
      setStatus(labels.saved)
      await loadDirectory(currentPath, false)
    } catch (err) {
      setError(formatSFTPError(err))
      setOpenFiles((prev) => prev.map((item) => (item.path === filePath ? { ...item, isSaving: false } : item)))
    }
  }, [currentPath, labels.saved, loadDirectory, openFiles, server.id])

  useEffect(() => {
    const handleSaveShortcut = (event: KeyboardEvent) => {
      if (!matchesShortcut(event, keyboardShortcuts.saveFile)) {
        return
      }

      const target = event.target as HTMLElement | null
      const tagName = target?.tagName.toLowerCase()
      if (target?.isContentEditable || tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
        return
      }

      const file = openFiles.find((item) => item.path === activeFilePath)
      if (!file) {
        return
      }

      event.preventDefault()
      if (!file.isSaving && file.content !== file.savedContent) {
        saveFile(file.path)
      }
    }

    window.addEventListener('keydown', handleSaveShortcut)
    return () => window.removeEventListener('keydown', handleSaveShortcut)
  }, [activeFilePath, keyboardShortcuts.saveFile, openFiles, saveFile])

  const closeFile = (filePath: string) => {
    const file = openFiles.find((item) => item.path === filePath)
    if (file && file.content !== file.savedContent) {
      setConfirmDialog({
        title: labels.confirmDirtyCloseTitle,
        description: labels.confirmDirtyCloseDescription,
        confirmLabel: labels.close,
        danger: true,
        onConfirm: () => closeFileWithoutConfirm(filePath),
      })
      return
    }

    closeFileWithoutConfirm(filePath)
  }

  const closeFileWithoutConfirm = (filePath: string) => {
    setOpenFiles((prev) => prev.filter((item) => item.path !== filePath))
    if (activeFilePath === filePath) {
      const nextFile = openFiles.find((item) => item.path !== filePath)
      setActiveFilePath(nextFile?.path ?? '')
    }
  }

  const reloadFile = (filePath: string) => {
    const file = openFiles.find((item) => item.path === filePath)
    if (!file) {
      return
    }

    if (file.content !== file.savedContent) {
      setConfirmDialog({
        title: labels.confirmReloadTitle,
        description: labels.confirmReloadDescription,
        confirmLabel: labels.reloadFromServer,
        danger: true,
        onConfirm: () => reloadFileWithoutConfirm(filePath),
      })
      return
    }

    reloadFileWithoutConfirm(filePath).catch((err) => setError(formatSFTPError(err)))
  }

  const reloadFileWithoutConfirm = async (filePath: string) => {
    setError('')
    try {
      await refreshOpenFileFromRemote(filePath)
      setStatus(labels.reloaded)
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const createFile = async () => {
    setPromptDialog({
      title: labels.newFile,
      label: labels.fileName,
      confirmLabel: labels.newFile,
      onConfirm: createFileWithName,
    })
  }

  const createFileWithName = async (name: string) => {
    const path = joinRemotePath(currentPath, name)
    setError('')

    try {
      await SFTPWriteFile({
        serverId: server.id,
        path,
        content: '',
        backup: false,
      })
      const file: OpenRemoteFile = {
        path,
        name: baseRemoteName(path),
        content: '',
        savedContent: '',
        size: 0,
        isSaving: false,
      }
      setOpenFiles((prev) => {
        const exists = prev.some((item) => item.path === path)
        return exists ? prev.map((item) => (item.path === path ? file : item)) : [...prev, file]
      })
      setActiveFilePath(path)
      setStatus(labels.created)
      await loadDirectory(currentPath, false)
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const createFolder = async () => {
    setPromptDialog({
      title: labels.newFolder,
      label: labels.folderName,
      confirmLabel: labels.newFolder,
      onConfirm: createFolderWithName,
    })
  }

  const createFolderWithName = async (name: string) => {
    setError('')
    try {
      await SFTPMkdir(server.id, joinRemotePath(currentPath, name))
      await loadDirectory(currentPath)
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const renameEntry = async (entry: SFTPEntry) => {
    setPromptDialog({
      title: labels.rename,
      label: labels.newName,
      initialValue: entry.name,
      confirmLabel: labels.rename,
      onConfirm: (nextName) => renameEntryWithName(entry, nextName),
    })
  }

  const renameEntryWithName = async (entry: SFTPEntry, nextName: string) => {
    if (nextName === entry.name) {
      return
    }
    const nextPath = joinRemotePath(parentRemotePath(entry.path), nextName)
    setError('')

    try {
      await SFTPRename(server.id, entry.path, nextPath)
      setOpenFiles((prev) =>
        prev.map((file) =>
          file.path === entry.path || (entry.isDir && file.path.startsWith(`${entry.path}/`))
            ? {
              ...file,
              path: entry.isDir ? `${nextPath}${file.path.slice(entry.path.length)}` : nextPath,
              name: entry.isDir ? file.name : nextName,
            }
            : file,
        ),
      )
      if (activeFilePath === entry.path || (entry.isDir && activeFilePath.startsWith(`${entry.path}/`))) {
        setActiveFilePath(entry.isDir ? `${nextPath}${activeFilePath.slice(entry.path.length)}` : nextPath)
      }
      await loadDirectory(currentPath)
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const deleteEntry = async (entry: SFTPEntry) => {
    setConfirmDialog({
      title: labels.confirmDeleteTitle,
      description: `${labels.confirmDeleteDescription} ${entry.path}`,
      confirmLabel: labels.delete,
      danger: true,
      onConfirm: () => deleteEntryWithoutConfirm(entry),
    })
  }

  const deleteEntryWithoutConfirm = async (entry: SFTPEntry) => {
    setError('')
    try {
      await SFTPRemove(server.id, entry.path)
      setOpenFiles((prev) => prev.filter((file) => file.path !== entry.path && !(entry.isDir && file.path.startsWith(`${entry.path}/`))))
      if (activeFilePath === entry.path || (entry.isDir && activeFilePath.startsWith(`${entry.path}/`))) {
        setActiveFilePath('')
      }
      await loadDirectory(currentPath)
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const uploadDroppedFiles = async (files: File[], overwrite = false) => {
    if (files.length === 0) {
      return
    }

    setError('')
    setStatus(labels.dropUploadPending)
    const uploadedPaths: string[] = []

    try {
      for (const file of files) {
        const data = await readFileAsBase64(file)
        const remotePath = joinRemotePath(currentPath, file.name)
        await SFTPUploadFile({
          serverId: server.id,
          remoteDir: currentPath,
          name: file.name,
          data,
          overwrite,
          backup: overwrite,
        })
        uploadedPaths.push(remotePath)
      }
      setStatus(`${labels.uploadComplete}: ${files.length}`)
      await loadDirectory(currentPath, false)
      await Promise.all(uploadedPaths.map((path) => refreshOpenFileFromRemote(path)))
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const handleDropFiles = async (files: File[]) => {
    const remoteNames = new Set(entries.filter((entry) => !entry.isDir).map((entry) => entry.name))
    const hasConflicts = files.some((file) => remoteNames.has(file.name))

    if (hasConflicts) {
      setConfirmDialog({
        title: labels.uploadOverwriteTitle,
        description: labels.uploadOverwriteDescription,
        confirmLabel: labels.upload,
        danger: true,
        onConfirm: () => uploadDroppedFiles(files, true),
      })
      return
    }

    await uploadDroppedFiles(files)
  }

  const uploadFile = async () => {
    setError('')
    try {
      const uploaded = await SFTPSelectLocalFileAndUpload(server.id, currentPath)
      if (!uploaded) {
        return
      }
      setStatus(labels.uploadComplete)
      await loadDirectory(currentPath, false)
      await Promise.all(openFiles.filter((file) => parentRemotePath(file.path) === currentPath).map((file) => refreshOpenFileFromRemote(file.path)))
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const downloadFile = async (filePath = selectedDownloadPath) => {
    if (!filePath) {
      return
    }

    setError('')
    try {
      await SFTPDownloadFile(server.id, filePath)
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const openExternalFile = async (filePath = selectedExternalPath, editorPath = selectedEditorPath) => {
    if (!filePath) {
      return
    }

    setError('')
    try {
      await OpenSFTPFileExternal(server.id, filePath, editorPath)
      if (editorPath) {
        setStoredExternalEditor(editorPath)
        setSelectedEditorPath(editorPath)
      }
      setStatus(labels.openExternal)
      await loadExternalSessions()
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const chooseAndOpenExternalFile = async (filePath = selectedExternalPath) => {
    if (!filePath) {
      return
    }

    setError('')
    try {
      const editorPath = await SelectExternalEditorApp()
      if (!editorPath) {
        return
      }
      await openExternalFile(filePath, editorPath)
    } catch (err) {
      setError(formatSFTPError(err))
    }
  }

  const refreshOpenFileFromRemote = async (filePath: string) => {
    if (!openFiles.some((file) => file.path === filePath)) {
      return
    }

    const result = await ReadSFTPFile(server.id, filePath)
    setOpenFiles((prev) =>
      prev.map((file) =>
        file.path === filePath
          ? {
            ...file,
            content: result.content,
            savedContent: result.content,
            size: result.size,
            isSaving: false,
          }
          : file,
      ),
    )
  }

  const updateExternalSession = async (
    session: main.ExternalEditSession,
    action: () => Promise<void>,
    successMessage: string,
    reloadDirectory = false,
    refreshOpenFile = false,
  ) => {
    setError('')
    setExternalSessionActions((prev) => ({ ...prev, [session.id]: successMessage }))
    try {
      await action()
      setStatus(successMessage)
      await loadExternalSessions()
      if (reloadDirectory) {
        await loadDirectory(currentPath, false)
      }
      if (refreshOpenFile) {
        await refreshOpenFileFromRemote(session.remotePath)
      }
    } catch (err) {
      setError(formatSFTPError(err))
    } finally {
      setExternalSessionActions((prev) => {
        const next = { ...prev }
        delete next[session.id]
        return next
      })
    }
  }

  const setWorkspaceFullscreen = async (nextFullscreen: boolean) => {
    if (nextFullscreen) {
      setIsFullscreen(true)
      WindowFullscreen()
      return
    }

    WindowUnfullscreen()
    setIsFullscreen(false)
  }

  useEffect(() => {
    setSelectedEditorPath(defaultEditorPath)
  }, [defaultEditorPath])

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(recentStorageKey) ?? '[]')
      setRecentPaths(Array.isArray(stored) ? stored.filter((item) => typeof item === 'string').slice(0, maxRecentFolders) : [])
    } catch {
      setRecentPaths([])
    }
    setCurrentPath('.')
    setEntries([])
    setOpenFiles([])
    setActiveFilePath('')
    setExternalSessions([])
    setExternalSessionActions({})
    externalSessionsRef.current = []
    setWorkspaceFullscreen(false).catch(() => setIsFullscreen(false))
    loadDirectory('.').catch((err) => setError(formatSFTPError(err)))
    loadExternalSessions().catch((err) => setError(formatSFTPError(err)))
  }, [recentStorageKey, server.id])

  useEffect(() => {
    if (initialTerminalOpen) {
      setTerminalOpen(true)
      onTerminalOpened?.()
    }
  }, [initialTerminalOpen, onTerminalOpened])

  useEffect(() => {
    if (!isFullscreen) {
      return
    }

    const previousOverflow = document.body.style.overflow
    const handleKeyDown = (event: KeyboardEvent) => {
      if (matchesShortcut(event, keyboardShortcuts.exitFullscreen)) {
        setWorkspaceFullscreen(false).catch(() => setIsFullscreen(false))
      }
    }

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isFullscreen, keyboardShortcuts.exitFullscreen])

  useEffect(() => {
    const resizeTimers = [50, 300, 900].map((delay) =>
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), delay),
    )

    return () => {
      resizeTimers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [isFullscreen])

  useEffect(() => {
    const updateTerminalMaxHeight = () => {
      const columnHeight = editorColumnRef.current?.clientHeight ?? window.innerHeight
      const visibleReserve = isFullscreen ? 180 : minEditorHeightWithTerminal
      const nextMaxHeight = Math.max(180, Math.min(isFullscreen ? 720 : 460, columnHeight - visibleReserve))
      setTerminalMaxHeight(nextMaxHeight)
      setTerminalHeight((currentHeight) => {
        if (currentHeight <= nextMaxHeight) {
          return currentHeight
        }
        localStorage.setItem('portline.sftp.terminalHeight', String(nextMaxHeight))
        return nextMaxHeight
      })
    }

    updateTerminalMaxHeight()

    const resizeObserver = new ResizeObserver(updateTerminalMaxHeight)
    if (editorColumnRef.current) {
      resizeObserver.observe(editorColumnRef.current)
    }
    window.addEventListener('resize', updateTerminalMaxHeight)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', updateTerminalMaxHeight)
    }
  }, [isFullscreen, terminalOpen])

  useEffect(() => {
    if (externalSessions.length === 0) {
      return
    }

    const interval = window.setInterval(() => {
      loadExternalSessions().catch((err) => setError(formatSFTPError(err)))
    }, 2000)

    return () => window.clearInterval(interval)
  }, [externalSessions.length, server.id])

  const handleTerminalHeightChange = (nextHeight: number) => {
    const clampedHeight = Math.min(nextHeight, terminalMaxHeight)
    setTerminalHeight(clampedHeight)
    localStorage.setItem('portline.sftp.terminalHeight', String(clampedHeight))
  }

  const closeWorkspace = () => {
    if (!isFullscreen) {
      onClose()
      return
    }

    setWorkspaceFullscreen(false)
      .catch(() => setIsFullscreen(false))
      .finally(onClose)
  }

  const workspaceClassName = isFullscreen
    ? 'fixed inset-0 z-50 flex h-[100dvh] max-h-[100dvh] min-h-0 w-screen flex-col overflow-hidden bg-white pb-[max(0.5rem,env(safe-area-inset-bottom))]'
    : 'flex h-[calc(100vh-220px)] max-h-[860px] min-w-0 flex-col overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm'

  return (
    <section className={workspaceClassName}>
      <div className="grid min-w-0 gap-3 border-b border-stone-200 bg-[var(--theme-shell-bg)] px-5 py-4 text-[var(--theme-shell-text)] xl:grid-cols-[minmax(0,1fr)_minmax(280px,720px)] xl:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">{labels.title}</h2>
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-semibold text-[var(--theme-primary-soft)]">
              {server.name}
            </span>
          </div>
          <p className="mt-1 text-sm text-stone-500">
            {labels.subtitle} {server.username}@{server.host}:{server.port}
          </p>
        </div>
        <div className="flex items-start justify-end gap-2 xl:justify-self-end">
          {(status || error) && (
            <div
              className={`min-w-0 max-w-full overflow-hidden break-words rounded-md px-3 py-2 text-sm font-medium ${error ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                }`}
            >
              {error || status}
            </div>
          )}
          <button
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-stone-300 bg-white text-stone-700 transition hover:bg-stone-100"
            type="button"
            onClick={closeWorkspace}
            title={labels.close}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <SFTPToolbar
        currentPath={currentPath}
        exitFullscreenLabel={exitFullscreenLabel}
        fullscreenLabel={fullscreenLabel}
        isFullscreen={isFullscreen}
        labels={labels}
        quickPaths={quickPaths}
        recentPaths={recentPaths}
        onFullscreenChange={setWorkspaceFullscreen}
        onNavigatePath={loadDirectory}
      />

      <div className="grid min-h-0 min-w-0 flex-1 grid-rows-[minmax(160px,35%)_minmax(0,1fr)] lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)] lg:grid-rows-none">
        <SFTPFileBrowser
          currentPath={currentPath}
          entries={entries}
          labels={labels}
          loading={loading}
          dragActive={dragActive}
          onDelete={deleteEntry}
          onDragActiveChange={setDragActive}
          onDropFiles={handleDropFiles}
          onNewFile={createFile}
          onDownload={(entry) => downloadFile(entry.path)}
          onNewFolder={createFolder}
          onOpenExternal={(entry) => openExternalFile(entry.path)}
          onOpenDirectory={loadDirectory}
          onOpenFile={openFile}
          onRefresh={() => loadDirectory(currentPath)}
          onRename={renameEntry}
          onUpload={uploadFile}
          onUp={() => loadDirectory(parentRemotePath(currentPath))}
        />

        <div ref={editorColumnRef} className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          <ExternalEditPanel
            labels={labels}
            loading={loading}
            canOpen={Boolean(selectedExternalPath)}
            sessions={externalSessions}
            sessionActions={externalSessionActions}
            selectedEditorPath={selectedEditorPath}
            autoUploadEnabled={autoUploadEnabled}
            onChooseApp={() => chooseAndOpenExternalFile()}
            onCloseSession={(session) => {
              if (session.dirty) {
                setConfirmDialog({
                  title: labels.closeExternal,
                  description: labels.confirmCloseDirtyExternal,
                  confirmLabel: labels.closeExternal,
                  danger: true,
                  onConfirm: () => updateExternalSession(session, () => CloseExternalEditSession(session.id), labels.closeExternal),
                })
                return
              }
              updateExternalSession(session, () => CloseExternalEditSession(session.id), labels.closeExternal)
            }}
            onDiscard={(session) => {
              if (session.dirty) {
                setConfirmDialog({
                  title: labels.discardExternal,
                  description: labels.confirmDiscardDirtyExternal,
                  confirmLabel: labels.discardExternal,
                  danger: true,
                  onConfirm: () => updateExternalSession(session, () => DiscardExternalEditSession(session.id), labels.discardExternal),
                })
                return
              }
              updateExternalSession(session, () => DiscardExternalEditSession(session.id), labels.discardExternal)
            }}
            onOpenDefault={() => openExternalFile(selectedExternalPath, selectedEditorPath)}
            onOpenPreset={(editorName) => openExternalFile(selectedExternalPath, editorName)}
            onOpenSystemApp={() => openExternalFile(selectedExternalPath, '')}
            onReveal={(session) =>
              updateExternalSession(session, () => RevealExternalEditLocalFile(session.id), labels.revealExternal)
            }
            presets={isMac ? macEditorPresets : []}
            onUpload={(session) =>
              updateExternalSession(session, () => UploadExternalEditSession(session.id), labels.uploadExternal, true, true)
            }
          />

          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <SFTPEditorTabs
              activePath={activeFilePath}
              files={openFiles}
              editorLayoutKey={isFullscreen ? 'fullscreen' : 'windowed'}
              labels={labels}
              saveShortcut={keyboardShortcuts.saveFile}
              onActivate={setActiveFilePath}
              onChange={(filePath, content) =>
                setOpenFiles((prev) => prev.map((file) => (file.path === filePath ? { ...file, content } : file)))
              }
              onClose={closeFile}
              onDownload={downloadFile}
              onOpenExternal={(filePath) => openExternalFile(filePath)}
              onReload={reloadFile}
              onSave={saveFile}
            />

            <SFTPTerminalPanel
              currentPath={currentPath}
              height={terminalHeight}
              isOpen={terminalOpen}
              labels={labels}
              layoutKey={isFullscreen ? 'fullscreen' : 'windowed'}
              maxHeight={terminalMaxHeight}
              onClose={() => setTerminalOpen(false)}
              onHeightChange={handleTerminalHeightChange}
              serverId={server.id}
              terminalAutoCwd={terminalAutoCwd}
              terminalFontSize={terminalFontSize}
              closeShortcut={keyboardShortcuts.closeTerminal}
              onOpen={() => setTerminalOpen(true)}
            />
          </div>
        </div>
      </div>

      {confirmDialog && (
        <ConfirmDialog
          cancelLabel={labels.cancel}
          confirmLabel={confirmDialog.confirmLabel ?? labels.confirm}
          danger={confirmDialog.danger}
          description={confirmDialog.description}
          title={confirmDialog.title}
          onCancel={() => setConfirmDialog(null)}
          onConfirm={async () => {
            const action = confirmDialog.onConfirm
            setConfirmDialog(null)
            await action()
          }}
        />
      )}

      {promptDialog && (
        <PromptDialog
          cancelLabel={labels.cancel}
          confirmLabel={promptDialog.confirmLabel}
          initialValue={promptDialog.initialValue ?? ''}
          label={promptDialog.label}
          title={promptDialog.title}
          onCancel={() => setPromptDialog(null)}
          onConfirm={async (value) => {
            const action = promptDialog.onConfirm
            setPromptDialog(null)
            await action(value)
          }}
        />
      )}
    </section>
  )
}

type ExternalEditPanelProps = {
  autoUploadEnabled: boolean
  canOpen: boolean
  labels: SFTPLabels
  loading: boolean
  sessions: main.ExternalEditSession[]
  sessionActions: Record<string, string>
  selectedEditorPath: string
  onChooseApp: () => void
  onCloseSession: (session: main.ExternalEditSession) => void
  onDiscard: (session: main.ExternalEditSession) => void
  onOpenDefault: () => void
  onOpenPreset: (editorName: string) => void
  onOpenSystemApp: () => void
  onReveal: (session: main.ExternalEditSession) => void
  onUpload: (session: main.ExternalEditSession) => void
  presets: string[]
}

function ExternalEditPanel({
  autoUploadEnabled,
  canOpen,
  labels,
  loading,
  sessions,
  sessionActions,
  selectedEditorPath,
  onChooseApp,
  onCloseSession,
  onDiscard,
  onOpenDefault,
  onOpenPreset,
  onOpenSystemApp,
  onReveal,
  onUpload,
  presets,
}: ExternalEditPanelProps) {
  const dirtyCount = sessions.filter((session) => session.dirty).length
  const closingCount = sessions.filter((session) => session.state === 'closing').length
  const openWithMenu = useExclusiveDropdown()

  const runAndClose = (action: () => void) => {
    openWithMenu.close()
    action()
  }

  return (
    <section className="border-b border-stone-200 bg-[#fbfaf7] px-4 py-2">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-stone-950">{labels.externalEdits}</h3>
            <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${autoUploadEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'}`}>
              {autoUploadEnabled ? labels.autoUploadOn : labels.autoUploadOff}
            </span>
            {sessions.length > 0 && (
              <span className="rounded-md bg-stone-200 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                {sessions.length} {labels.activeExternal}
              </span>
            )}
            {dirtyCount > 0 && (
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                {dirtyCount} {labels.dirtyExternal}
              </span>
            )}
            {closingCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                <Loader2 size={11} className="animate-spin" />
                {closingCount} {labels.closingExternal}
              </span>
            )}
          </div>
        </div>

        <div ref={openWithMenu.ref} className="relative">
          <button
            type="button"
            className={`inline-flex h-8 cursor-pointer list-none items-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 ${loading || !canOpen ? 'pointer-events-none bg-stone-100 text-stone-400' : ''
              }`}
            disabled={loading || !canOpen}
            onClick={openWithMenu.toggle}
            aria-expanded={openWithMenu.open}
          >
            <ExternalLink size={14} />
            {labels.openWith}
            <ChevronDown size={13} />
          </button>
          {openWithMenu.open && (
            <div className="absolute right-0 z-20 mt-2 grid w-64 max-w-[calc(100vw-2rem)] gap-1 rounded-md border border-stone-200 bg-white p-1 shadow-lg">
              {selectedEditorPath && (
                <MenuAction
                  icon={<Code2 size={14} />}
                  label={`${labels.openDefaultApp}: ${formatExternalEditorLabel(selectedEditorPath)}`}
                  onClick={() => runAndClose(onOpenDefault)}
                />
              )}
              <MenuAction icon={<ExternalLink size={14} />} label={labels.openSystemApp} onClick={() => runAndClose(onOpenSystemApp)} />
              {presets.map((editorName) => (
                <MenuAction
                  key={editorName}
                  icon={<Code2 size={14} />}
                  label={editorName === 'Visual Studio Code' ? 'VS Code' : editorName}
                  onClick={() => runAndClose(() => onOpenPreset(editorName))}
                />
              ))}
              <MenuAction icon={<FolderOpen size={14} />} label={labels.chooseApp} onClick={() => runAndClose(onChooseApp)} />
            </div>
          )}
        </div>
      </div>

      {sessions.length > 0 ? (
        <details className="mt-2">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-stone-600 hover:text-stone-900">
            <ChevronDown size={13} />
            {labels.externalEdits}
          </summary>
          <div className="mt-2 grid max-h-28 gap-1 overflow-y-auto">
            {sessions.map((session) => (
              <ExternalSessionRow
                key={session.id}
                labels={labels}
                pendingAction={sessionActions[session.id]}
                session={session}
                onCloseSession={onCloseSession}
                onDiscard={onDiscard}
                onUpload={onUpload}
              />
            ))}
          </div>
        </details>
      ) : (
        <p className="mt-1 text-xs text-stone-500">{labels.noExternalEdits}</p>
      )}
    </section>
  )
}

function ExternalSessionRow({
  labels,
  pendingAction,
  session,
  onCloseSession,
  onDiscard,
  onUpload,
}: {
  labels: SFTPLabels
  pendingAction?: string
  session: main.ExternalEditSession
  onCloseSession: (session: main.ExternalEditSession) => void
  onDiscard: (session: main.ExternalEditSession) => void
  onUpload: (session: main.ExternalEditSession) => void
}) {
  const isBusy = Boolean(pendingAction) || session.state === 'closing'
  const stateLabel = pendingAction || externalSessionStateLabel(session, labels)
  const stateClassName =
    session.state === 'closing' || pendingAction
      ? 'bg-sky-50 text-sky-800'
      : session.state === 'error'
        ? 'bg-red-50 text-red-800'
        : session.dirty
          ? 'bg-amber-50 text-amber-800'
          : 'bg-emerald-50 text-emerald-800'

  return (
    <div className="grid min-w-0 gap-2 rounded-md border border-stone-200 bg-white px-2 py-1.5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="truncate text-xs font-semibold text-stone-900">{baseRemoteName(session.remotePath)}</p>
          <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${stateClassName}`}>
            {isBusy && <Loader2 size={11} className="animate-spin" />}
            {stateLabel}
          </span>
        </div>
        <p className="truncate text-[11px] text-stone-500">{session.remotePath}</p>
      </div>
      <div className="flex flex-wrap gap-1.5 md:justify-end">
        <SessionAction disabled={isBusy} icon={<UploadCloud size={13} />} title={labels.uploadExternal} onClick={() => onUpload(session)} />
        <SessionAction disabled={isBusy} icon={<RotateCcw size={13} />} title={labels.discardExternal} onClick={() => onDiscard(session)} />
        <SessionAction disabled={isBusy} icon={<X size={13} />} title={labels.closeExternal} onClick={() => onCloseSession(session)} />
      </div>
    </div>
  )
}

function externalSessionStateLabel(session: main.ExternalEditSession, labels: SFTPLabels) {
  if (session.state === 'closing') {
    return session.stateMessage || labels.checkingExternal
  }
  if (session.state === 'error') {
    return session.stateMessage || labels.errorExternal
  }
  if (session.dirty || session.state === 'dirty') {
    return labels.dirtyExternal
  }
  return labels.cleanExternal
}

function MenuAction({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      className="flex h-8 w-full min-w-0 items-center gap-2 rounded-md px-2 text-left text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
      type="button"
      title={label}
      onClick={() => {
        onClick()
      }}
    >
      <span className="shrink-0">{icon}</span>
      <span className="truncate">{label}</span>
    </button>
  )
}

function SessionAction({ disabled = false, icon, onClick, title }: { disabled?: boolean; icon: ReactNode; onClick: () => void; title: string }) {
  return (
    <button
      className="group relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-stone-300 bg-white text-[11px] font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-400"
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={title}
      aria-label={title}
    >
      {icon}
      <span className="pointer-events-none absolute right-0 top-[calc(100%+6px)] z-30 whitespace-nowrap rounded-md bg-stone-900 px-2 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100">
        {title}
      </span>
    </button>
  )
}

function PromptDialog({
  cancelLabel,
  confirmLabel,
  initialValue,
  label,
  onCancel,
  onConfirm,
  title,
}: {
  cancelLabel: string
  confirmLabel: string
  initialValue: string
  label: string
  onCancel: () => void
  onConfirm: (value: string) => void
  title: string
}) {
  const [value, setValue] = useState(initialValue)
  const trimmedValue = value.trim()

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-stone-950/35 px-4" onMouseDown={onCancel}>
      <section
        className="grid w-full max-w-md gap-4 rounded-lg border border-stone-200 bg-white p-5 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div>
          <h3 className="text-base font-semibold text-stone-950">{title}</h3>
          <label className="mt-4 grid gap-1.5 text-sm font-medium text-stone-700">
            {label}
            <input
              autoFocus
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && trimmedValue) {
                  onConfirm(trimmedValue)
                }
                if (event.key === 'Escape') {
                  onCancel()
                }
              }}
              className="theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition"
            />
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <button
            className="inline-flex h-10 items-center justify-center rounded-md border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
            type="button"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            className="theme-primary-button inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:bg-stone-300"
            type="button"
            disabled={!trimmedValue}
            onClick={() => onConfirm(trimmedValue)}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

function ConfirmDialog({
  cancelLabel,
  confirmLabel,
  danger = false,
  description,
  onCancel,
  onConfirm,
  title,
}: {
  cancelLabel: string
  confirmLabel: string
  danger?: boolean
  description: string
  onCancel: () => void
  onConfirm: () => void
  title: string
}) {
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-stone-950/35 px-4" onMouseDown={onCancel}>
      <section
        className="grid w-full max-w-md gap-4 rounded-lg border border-stone-200 bg-white p-5 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div>
          <h3 className="text-base font-semibold text-stone-950">{title}</h3>
          <p className="mt-2 break-words text-sm leading-6 text-stone-500">{description}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            className="inline-flex h-10 items-center justify-center rounded-md border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
            type="button"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            className={`inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-semibold transition ${danger ? 'bg-red-600 text-white hover:bg-red-700' : 'theme-primary-button'
              }`}
            type="button"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
