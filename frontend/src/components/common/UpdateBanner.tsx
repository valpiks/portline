import { Download, X } from 'lucide-react'
import { main } from '../../../wailsjs/go/models'
import { Language } from '../../i18n/translations'

type UpdateBannerProps = {
  info: main.UpdateInfo
  language: Language
  offsetForError?: boolean
  onDismiss: () => void
  onDownload: () => void
}

export function UpdateBanner({ info, language, offsetForError = false, onDismiss, onDownload }: UpdateBannerProps) {
  const title = language === 'ru' ? 'Доступно обновление' : 'Update available'
  const description = language === 'ru'
    ? `Можно установить Portline ${info.latestVersion}. Сейчас установлена ${info.currentVersion}.`
    : `Portline ${info.latestVersion} is available. You have ${info.currentVersion}.`
  const topClassName = offsetForError ? 'top-40 sm:top-32' : 'top-4'

  return (
    <div className={`fixed left-4 right-4 ${topClassName} z-40 lg:left-[256px] lg:right-7`}>
      <section className="min-w-0 overflow-hidden rounded-lg border border-emerald-200 bg-emerald-50 shadow-lg">
        <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-start">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-emerald-950">{title}</h2>
            <p className="mt-1 break-words text-sm leading-6 text-emerald-800">{description}</p>
          </div>
          <button
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-emerald-700 px-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
            type="button"
            onClick={onDownload}
          >
            <Download size={15} />
            {language === 'ru' ? 'Скачать' : 'Download'}
          </button>
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-emerald-200 bg-white text-emerald-800 transition hover:bg-emerald-100"
            type="button"
            onClick={onDismiss}
            title={language === 'ru' ? 'Закрыть' : 'Close'}
          >
            <X size={15} />
          </button>
        </div>
      </section>
    </div>
  )
}
