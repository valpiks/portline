import { ArrowUp, Download, Edit3, ExternalLink, FilePlus, FileText, Folder, FolderPlus, Loader2, RefreshCw, Trash2, Upload, UploadCloud } from 'lucide-react'
import { DragEvent, MouseEvent, ReactNode, useMemo, useState } from 'react'
import { baseRemoteName, formatFileSize } from '../../sftp/path'
import { SFTPEntry, SFTPLabels } from '../../sftp/types'
import { ContextMenuItem, SFTPContextMenu } from './SFTPContextMenu'

type SFTPFileBrowserProps = {
  currentPath: string
  entries: SFTPEntry[]
  labels: SFTPLabels
  loading: boolean
  dragActive: boolean
  onDelete: (entry: SFTPEntry) => void
  onDownload: (entry: SFTPEntry) => void
  onDragActiveChange: (active: boolean) => void
  onDropFiles: (files: File[]) => void
  onNewFile: () => void
  onNewFolder: () => void
  onOpenExternal: (entry: SFTPEntry) => void
  onOpenDirectory: (path: string) => void
  onOpenFile: (entry: SFTPEntry) => void
  onRefresh: () => void
  onRename: (entry: SFTPEntry) => void
  onUpload: () => void
  onUp: () => void
}

type ContextMenuState = {
  entry: SFTPEntry | null
  x: number
  y: number
}

export function SFTPFileBrowser({
  currentPath,
  entries,
  labels,
  loading,
  dragActive,
  onDelete,
  onDownload,
  onDragActiveChange,
  onDropFiles,
  onNewFile,
  onNewFolder,
  onOpenExternal,
  onOpenDirectory,
  onOpenFile,
  onRefresh,
  onRename,
  onUpload,
  onUp,
}: SFTPFileBrowserProps) {
  const [activePath, setActivePath] = useState('')
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)

  const openEntry = (entry: SFTPEntry) => {
    setActivePath(entry.path)
    if (entry.isDir) {
      onOpenDirectory(entry.path)
      return
    }
    onOpenFile(entry)
  }

  const buildEntryMenuItems = (entry: SFTPEntry): ContextMenuItem[] => {
    const items: ContextMenuItem[] = [
      {
        icon: entry.isDir ? <Folder size={14} /> : <FileText size={14} />,
        label: entry.isDir ? labels.openFolder : labels.openFile,
        onClick: () => openEntry(entry),
      },
    ]

    if (!entry.isDir) {
      items.push(
        { icon: <Download size={14} />, label: labels.download, onClick: () => onDownload(entry) },
        { icon: <ExternalLink size={14} />, label: labels.openExternal, onClick: () => onOpenExternal(entry) },
      )
    }

    items.push(
      { icon: <Edit3 size={14} />, label: labels.rename, onClick: () => onRename(entry) },
      { icon: <Trash2 size={14} />, label: labels.delete, danger: true, onClick: () => onDelete(entry) },
    )

    return items
  }

  const backgroundMenuItems = useMemo<ContextMenuItem[]>(
    () => [
      { icon: <Upload size={14} />, label: labels.upload, onClick: onUpload },
      { icon: <FilePlus size={14} />, label: labels.newFile, onClick: onNewFile },
      { icon: <FolderPlus size={14} />, label: labels.newFolder, onClick: onNewFolder },
      { icon: <RefreshCw size={14} />, label: labels.refresh, onClick: onRefresh },
    ],
    [labels.newFile, labels.newFolder, labels.refresh, labels.upload, onNewFile, onNewFolder, onRefresh, onUpload],
  )

  const handleDragOver = (event: DragEvent) => {
    event.preventDefault()
    if (event.dataTransfer.types.includes('Files')) {
      onDragActiveChange(true)
    }
  }

  const handleDragLeave = (event: DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      onDragActiveChange(false)
    }
  }

  const handleDrop = (event: DragEvent) => {
    event.preventDefault()
    onDragActiveChange(false)
    const files = Array.from(event.dataTransfer.files).filter((file) => file.size >= 0)
    if (files.length > 0) {
      onDropFiles(files)
    }
  }

  const openContextMenu = (event: MouseEvent, entry: SFTPEntry | null) => {
    event.preventDefault()
    event.stopPropagation()
    setContextMenu({ entry, x: event.clientX, y: event.clientY })
  }

  return (
    <section
      className="relative flex min-h-0 flex-col overflow-hidden border-r border-stone-200 bg-[#fbfaf7]"
      onContextMenu={(event) => openContextMenu(event, null)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {dragActive && (
        <div className="absolute inset-2 z-20 grid place-items-center rounded-lg border-2 border-dashed border-[var(--theme-primary)] bg-white/95 text-center shadow-lg">
          <div className="grid gap-2 px-5">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
              <UploadCloud size={22} />
            </div>
            <div className="text-sm font-semibold text-stone-900">{labels.dropUpload}</div>
            <div className="max-w-xs text-xs leading-5 text-stone-500">{labels.dropUploadHint}</div>
          </div>
        </div>
      )}

      <div className="grid gap-3 border-b border-stone-200 px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-stone-900">{baseRemoteName(currentPath)}</h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <ExplorerAction title="Up" onClick={onUp}>
            <ArrowUp size={15} />
          </ExplorerAction>
          <ExplorerAction title={labels.refresh} onClick={onRefresh}>
            <RefreshCw className={loading ? 'animate-spin' : ''} size={15} />
          </ExplorerAction>
          <ExplorerAction title={labels.upload} onClick={onUpload}>
            <Upload size={15} />
          </ExplorerAction>
          <ExplorerAction title={labels.newFile} onClick={onNewFile}>
            <FilePlus size={15} />
          </ExplorerAction>
          <ExplorerAction title={labels.newFolder} onClick={onNewFolder}>
            <FolderPlus size={15} />
          </ExplorerAction>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="grid gap-2 px-3 py-8 text-center text-sm text-stone-500">
            <Loader2 className="mx-auto animate-spin text-stone-400" size={20} />
            <span>{labels.loading}</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="grid gap-2 px-3 py-8 text-center text-sm text-stone-500">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-white text-stone-400">
              <Folder size={19} />
            </div>
            <span>{labels.empty}</span>
            <span className="text-xs text-stone-400">{labels.contextMenuHint}</span>
          </div>
        ) : (
          <div className="grid gap-1">
            {entries.map((entry) => {
              const active = activePath === entry.path
              return (
                <button
                  key={entry.path}
                  className={`grid min-w-0 grid-cols-[minmax(0,1fr)] items-center gap-2 rounded-md px-3 py-2 text-left transition ${
                    active ? 'bg-[var(--theme-primary-soft)] text-[var(--theme-primary-hover)]' : 'text-stone-700 hover:bg-white'
                  }`}
                  type="button"
                  onClick={() => openEntry(entry)}
                  onContextMenu={(event) => openContextMenu(event, entry)}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-stone-500">
                      {entry.isDir ? <Folder size={16} /> : <FileText size={16} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{entry.name}</span>
                      <span className="block truncate text-xs text-stone-500">
                        {entry.isDir ? labels.directory : `${formatFileSize(entry.size)} · ${entry.mode}`}
                      </span>
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {contextMenu && (
        <SFTPContextMenu
          items={contextMenu.entry ? buildEntryMenuItems(contextMenu.entry) : backgroundMenuItems}
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
        />
      )}
    </section>
  )
}

function ExplorerAction({ children, onClick, title }: { children: ReactNode; onClick: () => void; title: string }) {
  return (
    <button
      className="group relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-stone-300 bg-white text-stone-700 transition hover:bg-stone-100"
      type="button"
      onClick={onClick}
      title={title}
    >
      {children}
      <span className="pointer-events-none absolute left-1/2 top-[calc(100%+6px)] z-30 -translate-x-1/2 whitespace-nowrap rounded-md bg-stone-900 px-2 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100">
        {title}
      </span>
    </button>
  )
}
