import CodeMirror from '@uiw/react-codemirror'
import { keymap } from '@codemirror/view'
import { Download, ExternalLink, RotateCcw, Save, X } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import { getCodeMirrorExtensions } from '../../sftp/codeMirror'
import { baseRemoteName, formatFileSize } from '../../sftp/path'
import { OpenRemoteFile, SFTPLabels } from '../../sftp/types'
import { shortcutToCodeMirrorKey } from '../../app/keyboardShortcuts'

type SFTPEditorTabsProps = {
  activePath: string
  editorLayoutKey: string
  files: OpenRemoteFile[]
  labels: SFTPLabels
  saveShortcut: string
  onActivate: (path: string) => void
  onChange: (path: string, content: string) => void
  onClose: (path: string) => void
  onDownload: (path: string) => void
  onOpenExternal: (path: string) => void
  onReload: (path: string) => void
  onSave: (path: string) => void
}

export function SFTPEditorTabs({
  activePath,
  editorLayoutKey,
  files,
  labels,
  saveShortcut,
  onActivate,
  onChange,
  onClose,
  onDownload,
  onOpenExternal,
  onReload,
  onSave,
}: SFTPEditorTabsProps) {
  const activeFile = files.find((file) => file.path === activePath)
  const editorExtensions = useMemo(() => {
    if (!activeFile) {
      return []
    }

    const saveCurrentFile = () => {
      if (!activeFile.isSaving && activeFile.content !== activeFile.savedContent) {
        onSave(activeFile.path)
      }
      return true
    }

    return [
      ...getCodeMirrorExtensions(activeFile.path),
      keymap.of([
        { key: shortcutToCodeMirrorKey(saveShortcut), run: saveCurrentFile, preventDefault: true },
      ]),
    ]
  }, [activeFile, onSave, saveShortcut])

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-white">
      {files.length > 0 && (
        <div className="flex min-h-[45px] min-w-0 items-end gap-1 overflow-x-auto border-b border-stone-200 bg-[#f8f6f0] px-3 pt-2">
          {files.map((file) => {
            const dirty = file.content !== file.savedContent
            return (
              <button
                key={file.path}
                className={`flex h-9 min-w-[160px] max-w-[260px] items-center justify-between gap-2 rounded-t-md border px-3 text-left text-sm ${
                  file.path === activePath
                    ? 'border-stone-200 border-b-white bg-white text-stone-950'
                    : 'border-transparent bg-transparent text-stone-500 hover:bg-white'
                }`}
                type="button"
                onClick={() => onActivate(file.path)}
              >
                <span className="min-w-0 truncate font-semibold">
                  {baseRemoteName(file.path)}
                  {dirty ? ' *' : ''}
                </span>
                <span
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md hover:bg-stone-100"
                  title={labels.close}
                  onClick={(event) => {
                    event.stopPropagation()
                    onClose(file.path)
                  }}
                >
                  <X size={13} />
                </span>
              </button>
            )
          })}
        </div>
      )}

      {activeFile ? (
        <>
          <div className="grid min-w-0 gap-3 border-b border-stone-200 px-4 py-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-stone-950">{baseRemoteName(activeFile.path)}</h3>
              <p className="break-all text-xs text-stone-500">
                {activeFile.path} · {formatFileSize(activeFile.size)} ·{' '}
                {activeFile.content === activeFile.savedContent ? labels.saved : labels.modified}
              </p>
            </div>

            <div className="flex min-w-0 flex-wrap gap-1.5 lg:justify-end">
              <EditorAction
                disabled={activeFile.isSaving || activeFile.content === activeFile.savedContent}
                title={labels.save}
                variant="primary"
                onClick={() => onSave(activeFile.path)}
              >
                <Save size={15} />
              </EditorAction>
              <EditorAction title={labels.reloadFromServer} onClick={() => onReload(activeFile.path)}>
                <RotateCcw size={15} />
              </EditorAction>
              <EditorAction title={labels.download} onClick={() => onDownload(activeFile.path)}>
                <Download size={15} />
              </EditorAction>
              <EditorAction title={labels.openExternal} onClick={() => onOpenExternal(activeFile.path)}>
                <ExternalLink size={15} />
              </EditorAction>
            </div>
          </div>

          <div className="sftp-editor-surface min-h-0 flex-1 overflow-hidden">
            <CodeMirror
              key={`${activeFile.path}:${editorLayoutKey}`}
              value={activeFile.content}
              height="100%"
              extensions={editorExtensions}
              basicSetup={{ foldGutter: true, lineNumbers: true }}
              onChange={(value) => onChange(activeFile.path, value)}
            />
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-center text-sm text-stone-500">
          {labels.noFile}
        </div>
      )}
    </section>
  )
}

function EditorAction({
  children,
  disabled = false,
  onClick,
  title,
  variant = 'secondary',
}: {
  children: ReactNode
  disabled?: boolean
  onClick: () => void
  title: string
  variant?: 'primary' | 'secondary'
}) {
  const className =
    variant === 'primary'
      ? 'theme-primary-button disabled:bg-stone-300'
      : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:bg-stone-100 disabled:text-stone-400'

  return (
    <button
      className={`group relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-sm font-semibold transition disabled:cursor-not-allowed ${className}`}
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={title}
      aria-label={title}
    >
      {children}
      <span className="pointer-events-none absolute right-0 top-[calc(100%+6px)] z-30 whitespace-nowrap rounded-md bg-stone-900 px-2 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100">
        {title}
      </span>
    </button>
  )
}
