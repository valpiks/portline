import { GenerateSSHKeyForm, ServerForm, ServiceForm, SSHKeyForm } from '../types'

export const defaultServerForm: ServerForm = {
  name: '',
  host: '',
  port: '22',
  username: '',
}

export const defaultServiceForm: ServiceForm = {
  name: '',
  type: 'http',
  localPort: '18080',
  remoteHost: '127.0.0.1',
  remotePort: '80',
}

export const defaultSSHKeyForm: SSHKeyForm = {
  name: '',
  privateKeyPath: '',
  publicKeyPath: '',
}

export const defaultGenerateSSHKeyForm: GenerateSSHKeyForm = {
  name: '',
  fileName: 'id_ed25519_server',
  passphrase: '',
  confirmPassphrase: '',
}

export const buildKeyFileName = (name: string) => {
  const suffix = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 42)

  return `id_ed25519_${suffix || 'server'}`
}
