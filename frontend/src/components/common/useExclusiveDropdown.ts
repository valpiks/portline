import { useEffect, useId, useRef, useState } from 'react'

export const dropdownOpenEvent = 'portline:dropdown-open'

export const notifyExclusiveDropdownOpen = (id: string) => {
  window.dispatchEvent(new CustomEvent<string>(dropdownOpenEvent, { detail: id }))
}

export function useExclusiveDropdown() {
  const id = useId()
  const ref = useRef<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(false)

  const close = () => setOpen(false)
  const openDropdown = () => {
    notifyExclusiveDropdownOpen(id)
    setOpen(true)
  }
  const toggle = () => {
    setOpen((current) => {
      if (!current) {
        notifyExclusiveDropdownOpen(id)
      }
      return !current
    })
  }

  useEffect(() => {
    const handleDropdownOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) {
        setOpen(false)
      }
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    window.addEventListener(dropdownOpenEvent, handleDropdownOpen)
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener(dropdownOpenEvent, handleDropdownOpen)
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [id])

  return { close, open, openDropdown, ref, toggle }
}
