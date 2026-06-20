import { database } from '../../../wailsjs/go/models'
import { ImportConfigPanel } from '../ImportConfigPanel'
import { PageHeader } from '../layout/PageHeader'
import { Language, Translator } from '../../i18n/translations'

type ImportPageProps = {
  language: Language
  servers: database.Server[]
  onError: (error: string) => void
  onImported: () => Promise<void>
  t: Translator
}

export function ImportPage({ language, servers, onError, onImported, t }: ImportPageProps) {
  return (
    <div className="grid min-w-0 gap-5">
      <PageHeader
        title={language === 'ru' ? 'Импорт / Экспорт' : 'Import / Export'}
        subtitle={
          language === 'ru'
            ? 'Перенос сохраненных серверов и сервисов между установками приложения.'
            : 'Move saved servers and services between app installations.'
        }
      />
      <ImportConfigPanel
        servers={servers}
        t={t}
        onImported={onImported}
        onError={onError}
      />
    </div>
  )
}
