import { FormEvent, useState } from 'react'
import {
  AddSSHKeyToAgent,
  CreateSSHKey,
  DeleteSSHKey,
  DiscoverSSHKeys,
  GenerateSSHKey,
  ListAgentKeys,
  ListSSHKeys,
} from '../../wailsjs/go/main/App'
import { database } from '../../wailsjs/go/models'
import {
  buildKeyFileName,
  defaultGenerateSSHKeyForm,
  defaultSSHKeyForm,
} from './defaultForms'
import { GenerateSSHKeyForm, SSHKeyForm } from '../types'

type UseSSHKeysInput = {
  loadServers: () => Promise<void>
  setError: (error: string) => void
}

export function useSSHKeys({ loadServers, setError }: UseSSHKeysInput) {
  const [sshKeys, setSSHKeys] = useState<database.SSHKey[]>([])
  const [agentKeys, setAgentKeys] = useState<database.AgentKey[]>([])
  const [discoveredKeys, setDiscoveredKeys] = useState<database.DiscoveredSSHKey[]>([])
  const [sshKeyForm, setSSHKeyForm] = useState<SSHKeyForm>(defaultSSHKeyForm)
  const [generateSSHKeyForm, setGenerateSSHKeyForm] = useState<GenerateSSHKeyForm>(defaultGenerateSSHKeyForm)
  const [keyPassphrases, setKeyPassphrases] = useState<Record<number, string>>({})

  const loadSSHKeys = async () => {
    const keys = (await ListSSHKeys()) ?? []
    setSSHKeys(keys)
  }

  const loadAgentKeys = async () => {
    const keys = (await ListAgentKeys()) ?? []
    setAgentKeys(keys)
  }

  const loadDiscoveredKeys = async () => {
    const keys = (await DiscoverSSHKeys()) ?? []
    setDiscoveredKeys(keys)
  }

  const setSSHKeyField = (name: keyof SSHKeyForm, value: string) => {
    setSSHKeyForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const setGenerateSSHKeyField = (name: keyof GenerateSSHKeyForm, value: string) => {
    setGenerateSSHKeyForm((prev) => {
      if (name === 'name') {
        const shouldUpdateFileName = !prev.fileName || prev.fileName === buildKeyFileName(prev.name)

        return {
          ...prev,
          name: value,
          fileName: shouldUpdateFileName ? buildKeyFileName(value) : prev.fileName,
        }
      }

      return {
        ...prev,
        [name]: value,
      }
    })
  }

  const handleCreateSSHKey = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    try {
      await CreateSSHKey(sshKeyForm)
      setSSHKeyForm(defaultSSHKeyForm)
      await loadSSHKeys()
      await loadDiscoveredKeys()
    } catch (err) {
      setError(String(err))
    }
  }

  const handleGenerateSSHKey = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (generateSSHKeyForm.passphrase !== generateSSHKeyForm.confirmPassphrase) {
      setError('Passphrases do not match')
      return
    }

    try {
      const result = await GenerateSSHKey({
        name: generateSSHKeyForm.name,
        fileName: generateSSHKeyForm.fileName,
        passphrase: generateSSHKeyForm.passphrase,
      })
      setGenerateSSHKeyForm(defaultGenerateSSHKeyForm)
      await loadSSHKeys()
      await loadDiscoveredKeys()
      if (result?.key?.id) {
        setKeyPassphrases((prev) => ({
          ...prev,
          [result.key.id]: '',
        }))
      }
    } catch (err) {
      setError(String(err))
    }
  }

  const handleUseDiscoveredKey = (key: database.DiscoveredSSHKey) => {
    setSSHKeyForm({
      name: key.name,
      privateKeyPath: key.privateKeyPath,
      publicKeyPath: key.publicKeyPath,
    })
  }

  const handleDeleteSSHKey = async (key: database.SSHKey) => {
    setError('')

    try {
      await DeleteSSHKey(key.id)
      await loadSSHKeys()
      await loadServers()
    } catch (err) {
      setError(String(err))
    }
  }

  const handleAddSSHKeyToAgent = async (key: database.SSHKey) => {
    setError('')

    try {
      await AddSSHKeyToAgent(key.id, keyPassphrases[key.id] ?? '')
      setKeyPassphrases((prev) => ({
        ...prev,
        [key.id]: '',
      }))
      await loadAgentKeys()
    } catch (err) {
      setError(String(err))
    }
  }

  return {
    agentKeys,
    discoveredKeys,
    generateSSHKeyForm,
    keyPassphrases,
    loadAgentKeys,
    loadDiscoveredKeys,
    loadSSHKeys,
    setKeyPassphrases,
    setGenerateSSHKeyField,
    setSSHKeyField,
    sshKeyForm,
    sshKeys,
    handleAddSSHKeyToAgent,
    handleCreateSSHKey,
    handleDeleteSSHKey,
    handleGenerateSSHKey,
    handleUseDiscoveredKey,
  }
}
