import { HelpCenter } from '../help/HelpCenter'
import { PageHeader } from '../layout/PageHeader'
import { Language } from '../../i18n/translations'
import { AppPage } from '../layout/AppShell'
import { HelpActionId } from '../help/helpContent'

type HelpPageProps = {
  language: Language
  onNavigate: (page: AppPage) => void
}

const actionPage: Record<HelpActionId, AppPage> = {
  openServers: 'servers',
  openKeys: 'keys',
  openImport: 'import',
  openTunnels: 'tunnels',
  openFiles: 'files',
  openDiagnostics: 'diagnostics',
  openSettings: 'settings',
}

export function HelpPage({ language, onNavigate }: HelpPageProps) {
  return (
    <div className="grid min-w-0 gap-5">
      <PageHeader
        title={language === 'ru' ? 'Помощь' : 'Help'}
        subtitle={
          language === 'ru'
            ? 'Короткие инструкции по основным функциям, SSH-ключам, туннелям, SFTP и типовым ошибкам.'
            : 'Short guides for core features, SSH keys, tunnels, SFTP, and common errors.'
        }
      />
      <HelpCenter language={language} onAction={(action) => onNavigate(actionPage[action])} />
    </div>
  )
}
