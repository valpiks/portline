export type ServerForm = {
  name: string
  host: string
  port: string
  username: string
}

export type ServiceForm = {
  name: string
  type: string
  localPort: string
  remoteHost: string
  remotePort: string
}

export type SSHKeyForm = {
  name: string
  privateKeyPath: string
  publicKeyPath: string
}

export type GenerateSSHKeyForm = {
  name: string
  fileName: string
  passphrase: string
  confirmPassphrase: string
}
