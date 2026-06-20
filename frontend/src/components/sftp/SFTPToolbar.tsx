import { ChevronDown, Maximize2, Minimize2, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { SFTPLabels } from '../../sftp/types'
import { useExclusiveDropdown } from '../common/useExclusiveDropdown'

type SFTPToolbarProps = {
  currentPath: string
  exitFullscreenLabel: string
  fullscreenLabel: string
  isFullscreen: boolean
  labels: SFTPLabels
  quickPaths: string[]
  recentPaths: string[]
  onFullscreenChange: (isFullscreen: boolean) => void
  onNavigatePath: (path: string) => void
}

const buttonClassName =
  'inline-flex h-9 min-w-0 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-400'

export function SFTPToolbar({
  currentPath,
  exitFullscreenLabel,
  fullscreenLabel,
  isFullscreen,
  labels,
  quickPaths,
  recentPaths,
  onFullscreenChange,
  onNavigatePath,
}: SFTPToolbarProps) {
  const [pathInput, setPathInput] = useState(currentPath)
  const pathMenu = useExclusiveDropdown()
  const pathQuery = pathInput.trim().toLowerCase()
  const rootPaths = ['.', '/', '/home', `/home/${pathInput.includes('/home/') ? pathInput.split('/home/')[1].split('/')[0] : ''}`]
    .filter((path) => path !== '/home/')
  const pathGroups = useMemo(
    () => [
      { title: 'Roots', paths: Array.from(new Set(rootPaths)) },
      { title: labels.quickPaths, paths: quickPaths },
      { title: labels.recentFolders, paths: recentPaths },
    ],
    [labels.quickPaths, labels.recentFolders, pathInput, quickPaths, recentPaths],
  )
  const filteredPathGroups = pathGroups
    .map((group) => ({
      ...group,
      paths: group.paths.filter((path) => !pathQuery || path.toLowerCase().includes(pathQuery)),
    }))
    .filter((group) => group.paths.length > 0)

  const navigatePath = (path: string) => {
    setPathInput(path)
    pathMenu.close()
    onNavigatePath(path)
  }

  useEffect(() => {
    setPathInput(currentPath)
  }, [currentPath])

  return (
    <div className="grid min-w-0 gap-3 border-b border-stone-200 bg-white p-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
      <div className="grid min-w-0 gap-3">
        <div ref={pathMenu.ref} className="relative min-w-0">
          <div className="theme-focus-ring grid h-10 min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center rounded-md border border-stone-300 bg-white text-sm text-slate-950 transition focus-within:border-[var(--theme-primary)]">
            <Search className="ml-3 text-stone-400" size={15} />
            <input
              id="sftp-path-input"
              value={pathInput}
              onChange={(event) => {
                setPathInput(event.target.value)
                pathMenu.openDropdown()
              }}
              onFocus={pathMenu.openDropdown}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  navigatePath(pathInput)
                }
                if (event.key === 'Escape') {
                  pathMenu.close()
                }
              }}
              className="h-full min-w-0 bg-transparent px-2 outline-none"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              className="mr-1 inline-flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
              type="button"
              onClick={pathMenu.toggle}
              title={labels.quickPaths}
            >
              <ChevronDown className={pathMenu.open ? 'rotate-180 transition' : 'transition'} size={16} />
            </button>
          </div>

          {pathMenu.open && (
            <div className="absolute left-0 right-0 top-[68px] z-30 max-h-72 overflow-y-auto rounded-md border border-stone-200 bg-white p-2 text-sm shadow-xl">
              {filteredPathGroups.length > 0 ? (
                filteredPathGroups.map((group) => (
                  <div key={group.title} className="grid gap-1 py-1">
                    <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-stone-400">{group.title}</div>
                    {group.paths.map((path) => (
                      <button
                        key={`${group.title}:${path}`}
                        className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md px-2 py-2 text-left transition hover:bg-stone-100 ${path === currentPath ? 'bg-[var(--theme-primary-soft)] text-[var(--theme-primary-hover)]' : 'text-stone-700'
                          }`}
                        type="button"
                        onClick={() => navigatePath(path)}
                      >
                        <span className="truncate font-semibold">{path}</span>
                        {path === currentPath && <span className="text-[11px] font-semibold">{labels.currentPath}</span>}
                      </button>
                    ))}
                  </div>
                ))
              ) : (
                <div className="px-2 py-4 text-center text-sm text-stone-400">{labels.noRecentFolders}</div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap justify-start gap-2 xl:justify-end">
        <button
          className={buttonClassName}
          type="button"
          onClick={() => onFullscreenChange(!isFullscreen)}
          title={isFullscreen ? exitFullscreenLabel : fullscreenLabel}
        >
          {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          {isFullscreen ? exitFullscreenLabel : fullscreenLabel}
        </button>
      </div>
    </div>
  )
}
