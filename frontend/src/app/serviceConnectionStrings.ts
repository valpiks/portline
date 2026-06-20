import { database } from '../../wailsjs/go/models'

export const getServiceAddress = (service: database.Service) => `127.0.0.1:${service.localPort}`

export const getServiceConnectionString = (service: database.Service) => {
  const address = getServiceAddress(service)

  switch (service.type) {
    case 'http':
    case 's3':
      return `http://${address}`
    case 'postgres':
      return `postgresql://<user>:<password>@${address}/<database>`
    case 'mysql':
      return `mysql://<user>:<password>@${address}/<database>`
    case 'mongodb':
      return `mongodb://<user>:<password>@${address}/<database>`
    case 'redis':
      return `redis://:<password>@${address}/0`
    default:
      return address
  }
}
