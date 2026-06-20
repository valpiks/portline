import { Cable, Database, KeyRound } from 'lucide-react'
import { Translator } from '../i18n/translations'

type DashboardHeaderProps = {
  serverCount: number
  t: Translator
}

export function DashboardHeader({ serverCount, t }: DashboardHeaderProps) {
  return (
    <header className="overflow-hidden rounded-lg border border-stone-200 bg-[var(--theme-shell-bg)] text-[var(--theme-shell-text)] shadow-sm">
      <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-shell-bg)]">
            <Cable size={24} strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--theme-primary-soft)]">{t('app.secureWorkspace')}</p>
            <h1 className="mt-2 text-2xl font-semibold">{t('app.title')}</h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-stone-300">
              {t('app.subtitle')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="min-w-[104px] rounded-md border border-white/10 bg-white/[0.06] px-3 py-2.5">
            <p className="text-xs text-stone-400">{t('app.servers')}</p>
            <p className="mt-1 text-xl font-semibold">{serverCount}</p>
          </div>
          <div className="min-w-[104px] rounded-md border border-white/10 bg-white/[0.06] px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-xs text-stone-400">
              <KeyRound size={13} />
              {t('app.auth')}
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--theme-primary-soft)]">ssh-agent</p>
          </div>
          <div className="min-w-[104px] rounded-md border border-white/10 bg-white/[0.06] px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-xs text-stone-400">
              <Database size={13} />
              {t('app.store')}
            </p>
            <p className="mt-1 text-sm font-semibold text-[#f0c36a]">SQLite</p>
          </div>
        </div>
      </div>
    </header>
  )
}
