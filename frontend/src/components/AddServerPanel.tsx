import { FormEvent } from 'react'
import { Plus, ServerCog } from 'lucide-react'
import { Translator } from '../i18n/translations'
import { ServerForm } from '../types'

type AddServerPanelProps = {
  form: ServerForm
  onSubmit: (event: FormEvent) => void
  onFieldChange: (name: keyof ServerForm, value: string) => void
  t: Translator
}

const inputClassName =
  'theme-focus-ring h-10 rounded-md border border-stone-300 bg-white px-3 text-slate-950 outline-none transition placeholder:text-stone-400'

export function AddServerPanel({ form, onSubmit, onFieldChange, t }: AddServerPanelProps) {
  return (
    <aside className="rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="rounded-t-lg border-b border-stone-200 bg-[#fbfaf7] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
            <ServerCog size={20} strokeWidth={2.4} />
          </div>
          <div>
            <h2 className="text-base font-semibold">{t('addServer.title')}</h2>
            <p className="text-sm text-stone-500">{t('addServer.subtitle')}</p>
          </div>
        </div>
      </div>

      <form onSubmit={onSubmit} className="grid gap-4 p-5">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
          {t('addServer.name')}
          <input
            name="name"
            value={form.name}
            onChange={(event) => onFieldChange('name', event.target.value)}
            placeholder={t('addServer.placeholderName')}
            className={inputClassName}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
          {t('addServer.host')}
          <input
            name="host"
            value={form.host}
            onChange={(event) => onFieldChange('host', event.target.value)}
            placeholder={t('addServer.placeholderHost')}
            className={inputClassName}
          />
        </label>

        <div className="grid grid-cols-[110px_1fr] gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
            {t('addServer.port')}
            <input
              name="port"
              value={form.port}
              onChange={(event) => onFieldChange('port', event.target.value)}
              placeholder="22"
              className={inputClassName}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
            {t('addServer.username')}
            <input
              name="username"
              value={form.username}
              onChange={(event) => onFieldChange('username', event.target.value)}
              placeholder={t('addServer.placeholderUsername')}
              className={inputClassName}
            />
          </label>
        </div>

        <button
          className="theme-primary-button mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition"
          type="submit"
        >
          <Plus size={17} strokeWidth={2.4} />
          {t('addServer.submit')}
        </button>
      </form>
    </aside>
  )
}
