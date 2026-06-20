import { useState } from 'react'
import { AlertTriangle, Clipboard, X } from 'lucide-react'
import { Language } from '../../i18n/translations'

type ErrorBannerProps = {
  title: string
  description: string
  action?: string
  raw?: string
  language: Language
  floating?: boolean
  onDismiss?: () => void
}

const copyToClipboard = async (value: string) => {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(value)
  }
}

export function ErrorBanner({ title, description, action, raw, language, floating = false, onDismiss }: ErrorBannerProps) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const labels = language === 'ru'
    ? { details: 'Детали', copy: 'Копировать', close: 'Закрыть' }
    : { details: 'Details', copy: 'Copy', close: 'Close' }
  const banner = (
    <section className="min-w-0 overflow-hidden rounded-lg border border-red-200 bg-red-50 shadow-lg">
      <div className="grid gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-start">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white text-red-700">
          <AlertTriangle size={18} strokeWidth={2.4} />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-red-900">{title}</h2>
          <p className="mt-1 break-words text-sm leading-6 text-red-800">{description}</p>
          {action && <p className="mt-2 break-words text-sm font-medium text-red-900">{action}</p>}
          {raw && (
            <div className="mt-3 grid gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  className="inline-flex h-8 items-center rounded-md border border-red-200 bg-white px-3 text-xs font-semibold text-red-800 transition hover:bg-red-100"
                  type="button"
                  onClick={() => setDetailsOpen((current) => !current)}
                >
                  {labels.details}
                </button>
                <button
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 text-xs font-semibold text-red-800 transition hover:bg-red-100"
                  type="button"
                  onClick={() => copyToClipboard(raw).catch(() => undefined)}
                >
                  <Clipboard size={13} />
                  {labels.copy}
                </button>
              </div>
              {detailsOpen && (
                <pre className="max-h-44 overflow-auto whitespace-pre-wrap break-words rounded-md border border-red-200 bg-white p-3 text-xs text-red-900">
                  {raw}
                </pre>
              )}
            </div>
          )}
        </div>
        {onDismiss && (
          <button
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 bg-white text-red-800 transition hover:bg-red-100"
            type="button"
            onClick={onDismiss}
            title={labels.close}
          >
            <X size={15} />
          </button>
        )}
      </div>
    </section>
  )

  if (floating) {
    return (
      <div className="fixed left-4 right-4 top-4 z-50 lg:left-[256px] lg:right-7">
        {banner}
      </div>
    )
  }

  return banner
}
