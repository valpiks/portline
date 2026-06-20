import { database } from '../../../wailsjs/go/models'
import { SSHKeysPanel } from '../SSHKeysPanel'
import { PageHeader } from '../layout/PageHeader'
import { GenerateSSHKeyForm, SSHKeyForm } from '../../types'
import { Language, Translator } from '../../i18n/translations'
import { FormEvent } from 'react'

type KeysPageProps = {
  agentKeys: database.AgentKey[]
  discoveredKeys: database.DiscoveredSSHKey[]
  form: SSHKeyForm
  generateForm: GenerateSSHKeyForm
  keys: database.SSHKey[]
  language: Language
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

export function KeysPage({
  agentKeys,
  discoveredKeys,
  form,
  generateForm,
  keys,
  language,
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
}: KeysPageProps) {
  return (
    <div className="grid min-w-0 gap-5">
      <PageHeader
        title={language === 'ru' ? 'SSH-ключи' : 'SSH Keys'}
        subtitle={
          language === 'ru'
            ? 'Создание, подключение локальных ключей, добавление в ssh-agent и просмотр сохраненных ключей.'
            : 'Create keys, attach local keys, add them to ssh-agent, and review saved keys.'
        }
      />
      <SSHKeysPanel
        keys={keys}
        agentKeys={agentKeys}
        discoveredKeys={discoveredKeys}
        form={form}
        generateForm={generateForm}
        passphrasesByKey={passphrasesByKey}
        onAddToAgent={onAddToAgent}
        onCreateKey={onCreateKey}
        onDeleteKey={onDeleteKey}
        onDiscoverKeys={onDiscoverKeys}
        onFieldChange={onFieldChange}
        onGenerateFieldChange={onGenerateFieldChange}
        onGenerateKey={onGenerateKey}
        onPassphraseChange={onPassphraseChange}
        onUseDiscoveredKey={onUseDiscoveredKey}
        t={t}
      />
    </div>
  )
}
