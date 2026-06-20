import { Eraser, Terminal as TerminalIcon, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { SendTerminalData } from '../../../wailsjs/go/main/App'
import { normalizeRemotePath, shellQuoteRemotePath } from '../../sftp/path'
import { SFTPLabels } from '../../sftp/types'
import { TerminalComponent } from '../Terminal'

const MIN_TERMINAL_HEIGHT = 160
const MAX_TERMINAL_HEIGHT = 720
const DEFAULT_TERMINAL_HEIGHT = 280

type SFTPTerminalPanelProps = {
  currentPath: string
  height: number
  isOpen: boolean
  labels: SFTPLabels
  layoutKey: string
  maxHeight: number
  onHeightChange: (height: number) => void
  onClose: () => void
  serverId: number
  terminalAutoCwd: boolean
  terminalFontSize: number
  closeShortcut: string
  onOpen: () => void
}

export function SFTPTerminalPanel({
  currentPath,
  height,
  isOpen,
  labels,
  layoutKey,
  maxHeight,
  onHeightChange,
  onClose,
  serverId,
  terminalAutoCwd,
  terminalFontSize,
  closeShortcut,
  onOpen,
}: SFTPTerminalPanelProps) {
  const [sessionKey, setSessionKey] = useState(0)
  const [hasActiveSession, setHasActiveSession] = useState(false)
  const sessionIdRef = useRef('')
  const lastSyncedPathRef = useRef('')
  const resizeStartRef = useRef<{ startY: number; startHeight: number } | null>(null)

  const syncWorkingDirectory = async (path: string, sessionId: string) => {
    const normalized = normalizeRemotePath(path)
    if (!terminalAutoCwd || !sessionId || normalized === lastSyncedPathRef.current) {
      return
    }

    const targetPath = normalized === '.' ? '~' : normalized
    const quotedPath = targetPath === '~' ? '~' : shellQuoteRemotePath(targetPath)

    try {
      await SendTerminalData(sessionId, `cd ${quotedPath}\r`)
      lastSyncedPathRef.current = normalized
    } catch {
      // Ignore cd failures; the shell may still be usable.
    }
  }

  useEffect(() => {
    if (!isOpen) {
      lastSyncedPathRef.current = ''
      return
    }

    const timers = [50, 300, 900].map((delay) =>
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), delay),
    )

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [height, isOpen, layoutKey, sessionKey])

  useEffect(() => {
    if (!isOpen || !sessionIdRef.current) {
      return
    }

    syncWorkingDirectory(currentPath, sessionIdRef.current)
  }, [currentPath, isOpen, terminalAutoCwd])

  const handleReconnect = () => {
    lastSyncedPathRef.current = ''
    sessionIdRef.current = ''
    setHasActiveSession(false)
    setSessionKey((value) => value + 1)
  }

  const handleInterrupt = () => {
    if (sessionIdRef.current) {
      SendTerminalData(sessionIdRef.current, '\x03').catch(() => undefined)
    }
  }

  const handleClear = () => {
    window.dispatchEvent(new CustomEvent('portline-terminal-clear'))
  }

  const clampHeight = (nextHeight: number) =>
    Math.max(MIN_TERMINAL_HEIGHT, Math.min(MAX_TERMINAL_HEIGHT, maxHeight, nextHeight))

  const handleResizePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    resizeStartRef.current = { startY: event.clientY, startHeight: height }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleResizePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeStartRef.current) {
      return
    }

    const delta = resizeStartRef.current.startY - event.clientY
    onHeightChange(clampHeight(resizeStartRef.current.startHeight + delta))
  }

  const handleResizePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    resizeStartRef.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)
    window.dispatchEvent(new Event('resize'))
  }

  if (!isOpen) {
    return (
      <div className="border-t border-stone-200 bg-[#f8f6f0] px-4 py-2">
        <button
          className="inline-flex h-9 items-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
          type="button"
          onClick={onOpen}
        >
          <TerminalIcon size={15} />
          {labels.openTerminal}
        </button>
      </div>
    )
  }

  return (
    <section className="flex shrink-0 flex-col border-t border-stone-300 bg-[#1e1e1e]" style={{ height: clampHeight(height) }}>
      <div
        className="group flex h-2 shrink-0 cursor-row-resize items-center justify-center border-b border-stone-700 bg-[#151515]"
        title={labels.resizeTerminal}
        onPointerDown={handleResizePointerDown}
        onPointerMove={handleResizePointerMove}
        onPointerUp={handleResizePointerUp}
      >
        <div className="h-1 w-10 rounded-full bg-stone-600 transition group-hover:bg-stone-400" />
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-stone-700 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <TerminalIcon size={15} className="shrink-0 text-stone-300" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-stone-100">{labels.terminal}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <PanelAction icon={<Zap size={14} />} label={labels.terminalInterrupt} onClick={handleInterrupt} disabled={!hasActiveSession} />
          <PanelAction icon={<Eraser size={14} />} label={labels.terminalClear} onClick={handleClear} />
          <PanelAction icon={<TerminalIcon size={14} />} label={labels.terminalReconnect} onClick={handleReconnect} />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        <TerminalComponent
          key={`${serverId}:${sessionKey}`}
          serverId={serverId}
          embedded
          layoutKey={layoutKey}
          fontSize={terminalFontSize}
          closeShortcut={closeShortcut}
          className="h-full"
          onEscape={onClose}
          onSessionReady={(sessionId) => {
            sessionIdRef.current = sessionId
            setHasActiveSession(true)
            window.setTimeout(() => {
              syncWorkingDirectory(currentPath, sessionId)
            }, 120)
          }}
          onSessionClosed={() => {
            sessionIdRef.current = ''
            setHasActiveSession(false)
          }}
        />
      </div>
    </section>
  )
}

export { DEFAULT_TERMINAL_HEIGHT, MAX_TERMINAL_HEIGHT, MIN_TERMINAL_HEIGHT }

function PanelAction({
  icon,
  label,
  onClick,
  disabled = false,
}: {
  icon: React.ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-stone-600 bg-stone-900 px-2.5 text-xs font-semibold text-stone-200 transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-stone-900"
      type="button"
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}
