import { type ReactNode, useEffect, useRef } from 'react'
import { dropdownOpenEvent, notifyExclusiveDropdownOpen } from '../common/useExclusiveDropdown'

export type ContextMenuItem = {
  danger?: boolean
  disabled?: boolean
  icon?: ReactNode
  label: string
  onClick: () => void
}

type SFTPContextMenuProps = {
  items: ContextMenuItem[]
  onClose: () => void
  x: number
  y: number
}

export function SFTPContextMenu({ items, onClose, x, y }: SFTPContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const menuId = 'sftp-context-menu'
    notifyExclusiveDropdownOpen(menuId)
    const handleDropdownOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== menuId) {
        onClose()
      }
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        onClose()
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    const handleViewportChange = () => onClose()

    window.addEventListener(dropdownOpenEvent, handleDropdownOpen)
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleViewportChange, true)
    window.addEventListener('wheel', handleViewportChange, true)
    window.addEventListener('resize', handleViewportChange)
    return () => {
      window.removeEventListener(dropdownOpenEvent, handleDropdownOpen)
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleViewportChange, true)
      window.removeEventListener('wheel', handleViewportChange, true)
      window.removeEventListener('resize', handleViewportChange)
    }
  }, [onClose])

  useEffect(() => {
    const menu = menuRef.current
    if (!menu) {
      return
    }

    const rect = menu.getBoundingClientRect()
    const maxX = window.innerWidth - rect.width - 8
    const maxY = window.innerHeight - rect.height - 8
    menu.style.left = `${Math.max(8, Math.min(x, maxX))}px`
    menu.style.top = `${Math.max(8, Math.min(y, maxY))}px`
  }, [x, y])

  return (
    <div
      ref={menuRef}
      className="fixed z-[80] min-w-[180px] rounded-md border border-stone-200 bg-white p-1 shadow-xl"
      style={{ left: x, top: y }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item) => (
        <button
          key={item.label}
          className={`flex h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
            item.danger
              ? 'text-red-700 hover:bg-red-50'
              : 'text-stone-700 hover:bg-stone-100'
          }`}
          type="button"
          disabled={item.disabled}
          onClick={() => {
            item.onClick()
            onClose()
          }}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  )
}
