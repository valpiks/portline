import { FormEvent, useRef } from 'react'
import { Database, FileKey2, KeyRound, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { database } from '../../wailsjs/go/models'
import { Translator } from '../i18n/translations'
import { GenerateSSHKeyForm, SSHKeyForm } from '../types'
import { EmptyState } from './common/EmptyState'

type SSHKeysPanelProps = {
  keys: database.SSHKey[]
  agentKeys: database.AgentKey[]
  discoveredKeys: database.DiscoveredSSHKey[]
  form: SSHKeyForm
  generateForm: GenerateSSHKeyForm
  passphrasesByKey: Record<number, string>
  onAddToAgent: (key: database.SSHKey) => void
  onCreateKey: (event: FormEvent) => void
  onDeleteKey: (key: database.SSHKey) => void
  onDiscoverKeys: () => void
  onFieldChange: (name: keyof SSHKeyForm, value: string) => void
  onGenerateFieldChange: (name: keyof GenerateSSHKeyForm, value: string) => void
  onGenerateKey: (event: FormEvent) => void
  onPassphraseChange: (keyId: number, value: string) => void
  onUseDiscoveredKey: (key: database.DiscoveredSSHKey) => void
  t: Translator
}

const inputClassName =
  'theme-focus-ring h-9 w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none transition placeholder:text-stone-400'

const getKeyInAgent = (key: database.SSHKey, agentKeys: database.AgentKey[]) => {
  if (!key.fingerprint) {
    return false
  }

  return agentKeys.some((agentKey) => agentKey.fingerprint === key.fingerprint)
}

export function SSHKeysPanel({
  keys,
  agentKeys,
  discoveredKeys,
  form,
  generateForm,
  passphrasesByKey,
  onAddToAgent,
  onCreateKey,
  onDeleteKey,
  onDiscoverKeys,
  onFieldChange,
  onGenerateFieldChange,
  onGenerateKey,
  onPassphraseChange,
  onUseDiscoveredKey,
  t,
}: SSHKeysPanelProps) {
  const createFormRef = useRef<HTMLFormElement | null>(null)
  const addExistingFormRef = useRef<HTMLFormElement | null>(null)
  const scrollToCreateForm = () => createFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const scrollToAddExistingForm = () => addExistingFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const isRussian = t('ssh.title') === 'SSH-ключи'
  const emptyCopy = isRussian
    ? {
      discoveredDescription: 'Сканирует типовые локальные пути SSH-ключей, чтобы добавить найденные ключи без ручного ввода путей.',
      savedDescription: 'Сохраненные ключи можно привязывать к серверам и загружать в ssh-agent для SSH-проверок, туннелей и SFTP.',
    }
    : {
      discoveredDescription: 'Scan common local SSH paths and add found keys without typing file paths manually.',
      savedDescription: 'Saved keys can be attached to servers and loaded into ssh-agent for SSH checks, tunnels, and SFTP.',
    }

  return (
    <aside className="grid gap-4">
      <section className="rounded-lg border border-stone-200 bg-white shadow-sm">
        <div className="rounded-t-lg border-b border-stone-200 bg-[#fbfaf7] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
              <KeyRound size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h2 className="text-base font-semibold">{t('ssh.title')}</h2>
              <p className="text-sm text-stone-500">{keys.length} {t('ssh.savedKeys')}</p>
            </div>
          </div>
        </div>

        <form ref={createFormRef} onSubmit={onGenerateKey} className="grid gap-3 border-b border-stone-200 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
            <FileKey2 size={14} />
            {t('ssh.createNew')}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('addServer.name')}
              <input
                value={generateForm.name}
                onChange={(event) => onGenerateFieldChange('name', event.target.value)}
                placeholder="Main VPS key"
                className={inputClassName}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('ssh.fileName')}
              <input
                value={generateForm.fileName}
                onChange={(event) => onGenerateFieldChange('fileName', event.target.value)}
                placeholder="id_ed25519_main_vps"
                className={inputClassName}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('ssh.passphrase')}
              <input
                value={generateForm.passphrase}
                onChange={(event) => onGenerateFieldChange('passphrase', event.target.value)}
                placeholder={t('ssh.optional')}
                type="password"
                className={inputClassName}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('ssh.repeat')}
              <input
                value={generateForm.confirmPassphrase}
                onChange={(event) => onGenerateFieldChange('confirmPassphrase', event.target.value)}
                placeholder={t('ssh.optional')}
                type="password"
                className={inputClassName}
              />
            </label>
          </div>

          <button
            className="theme-primary-button inline-flex h-9 w-fit items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition"
            type="submit"
          >
            <Plus size={17} strokeWidth={2.4} />
            {t('ssh.createKey')}
          </button>
        </form>

        <form ref={addExistingFormRef} onSubmit={onCreateKey} className="grid gap-3 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
            <KeyRound size={14} />
            {t('ssh.addExisting')}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('addServer.name')}
              <input
                value={form.name}
                onChange={(event) => onFieldChange('name', event.target.value)}
                placeholder="MacBook key"
                className={inputClassName}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700">
              {t('ssh.privateKeyPath')}
              <input
                value={form.privateKeyPath}
                onChange={(event) => onFieldChange('privateKeyPath', event.target.value)}
                placeholder="/Users/me/.ssh/id_ed25519"
                className={inputClassName}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-stone-700 md:col-span-2">
              {t('ssh.publicKeyPath')}
              <input
                value={form.publicKeyPath}
                onChange={(event) => onFieldChange('publicKeyPath', event.target.value)}
                placeholder="/Users/me/.ssh/id_ed25519.pub"
                className={inputClassName}
              />
            </label>
          </div>

          <button
            className="inline-flex h-9 w-fit items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
            type="submit"
          >
            <Plus size={17} strokeWidth={2.4} />
            {t('ssh.addKey')}
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
            <RefreshCw size={14} />
            {t('ssh.found')}
          </div>
          <button
            className="inline-flex h-8 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
            type="button"
            onClick={onDiscoverKeys}
          >
            {t('ssh.scan')}
          </button>
        </div>

        <div className="mt-4 grid gap-2">
          {discoveredKeys.length === 0 ? (
            <EmptyState
              compact
              icon={<RefreshCw size={22} />}
              title={t('ssh.noDiscovered')}
              description={emptyCopy.discoveredDescription}
              actions={[{ label: t('ssh.scan'), onClick: onDiscoverKeys }]}
            />
          ) : (
            discoveredKeys.map((key) => (
              <div key={key.privateKeyPath} className="rounded-md border border-stone-200 bg-[#fbfaf7] p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="break-words text-sm font-semibold text-stone-900">{key.name}</div>
                    <div className="mt-1 break-all text-xs font-medium text-stone-500">{key.privateKeyPath}</div>
                    {key.fingerprint && <div className="mt-1 break-all text-xs text-stone-400">{key.fingerprint}</div>}
                  </div>
                  <button
                    className="theme-primary-button inline-flex h-8 shrink-0 items-center justify-center rounded-md px-3 text-xs font-semibold transition"
                    type="button"
                    onClick={() => onUseDiscoveredKey(key)}
                  >
                    {t('ssh.use')}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
          <Database size={14} />
          {t('ssh.savedKeys')}
        </div>

        <div className="mt-4 grid gap-3">
          {keys.length === 0 ? (
            <EmptyState
              compact
              icon={<KeyRound size={22} />}
              title={t('ssh.noSaved')}
              description={emptyCopy.savedDescription}
              actions={[
                { label: t('ssh.createKey'), onClick: scrollToCreateForm },
                { label: t('ssh.addExisting'), onClick: scrollToAddExistingForm, variant: 'secondary' },
              ]}
            />
          ) : (
            keys.map((key) => {
              const isInAgent = getKeyInAgent(key, agentKeys)

              return (
                <div key={key.id} className="rounded-md border border-stone-200 bg-[#fbfaf7] p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="break-words text-sm font-semibold text-stone-900">{key.name}</div>
                        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${isInAgent ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                          {isInAgent ? t('ssh.inAgent') : t('ssh.notInAgent')}
                        </span>
                      </div>
                      <div className="mt-1 break-all text-xs font-medium text-stone-500">{key.privateKeyPath}</div>
                      {key.fingerprint && <div className="mt-1 break-all text-xs text-stone-400">{key.fingerprint}</div>}
                    </div>
                    <button
                      className="inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-red-200 bg-white px-2 text-red-700 transition hover:bg-red-50"
                      type="button"
                      onClick={() => onDeleteKey(key)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="mt-3 grid gap-2 md:grid-cols-[minmax(0,1fr)_auto]">
                    <input
                      value={passphrasesByKey[key.id] ?? ''}
                      onChange={(event) => onPassphraseChange(key.id, event.target.value)}
                      placeholder={t('ssh.passphraseIfNeeded')}
                      type="password"
                      className={inputClassName}
                    />
                    <button
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
                      type="button"
                      onClick={() => onAddToAgent(key)}
                    >
                      <ShieldCheck size={15} />
                      {t('ssh.addToAgent')}
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>
    </aside>
  )
}
