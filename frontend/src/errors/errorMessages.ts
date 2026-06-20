import { Language } from '../i18n/translations'

export type FriendlyError = {
  title: string
  description: string
  action?: string
}

const includesAny = (value: string, needles: string[]) => needles.some((needle) => value.includes(needle))

export function getFriendlyError(error: unknown, language: Language): FriendlyError {
  const raw = String(error || '')
  const normalized = raw.toLowerCase()
  const ru = language === 'ru'

  if (includesAny(normalized, ['address already in use', 'bind: address', 'bind'])) {
    return {
      title: ru ? 'Локальный порт занят' : 'Local port is busy',
      description: ru
        ? 'Другой процесс уже использует этот порт. Выберите другой local port или остановите процесс, который его держит.'
        : 'Another process is already using this port. Choose another local port or stop the process that owns it.',
      action: ru ? 'Попробуйте следующий порт, например 18081 вместо 18080.' : 'Try the next port, for example 18081 instead of 18080.',
    }
  }

  if (includesAny(normalized, ['permission denied', 'unable to authenticate', 'auth failed'])) {
    return {
      title: ru ? 'SSH-аутентификация не прошла' : 'SSH authentication failed',
      description: ru
        ? 'Сервер не принял текущий ключ или пользователя. Проверьте username, привязанный ключ и наличие ключа в ssh-agent.'
        : 'The server did not accept the current key or user. Check the username, attached key, and ssh-agent.',
      action: ru ? 'Откройте SSH-ключи, добавьте ключ в agent и повторите проверку.' : 'Open SSH Keys, add the key to agent, and retry the check.',
    }
  }

  if (includesAny(normalized, ['ssh-agent', 'agent refused', 'agent:'])) {
    return {
      title: ru ? 'Проблема с ssh-agent' : 'ssh-agent problem',
      description: ru
        ? 'Приложение не смогло использовать ssh-agent или ключ не загружен в agent.'
        : 'The app could not use ssh-agent, or the key is not loaded into the agent.',
      action: ru ? 'Добавьте нужный ключ в agent на странице SSH-ключей.' : 'Add the required key to agent on the SSH Keys page.',
    }
  }

  if (includesAny(normalized, ['timed out', 'timeout', 'i/o timeout'])) {
    return {
      title: ru ? 'Подключение не успело выполниться' : 'Connection timed out',
      description: ru
        ? 'Хост может быть недоступен, SSH-порт закрыт фаерволом или указан неправильный адрес.'
        : 'The host may be unreachable, the SSH port may be blocked, or the address may be wrong.',
      action: ru ? 'Проверьте host, port и доступность сервера из сети.' : 'Check host, port, and server network reachability.',
    }
  }

  if (includesAny(normalized, ['connection refused', 'connect: refused'])) {
    return {
      title: ru ? 'Соединение отклонено' : 'Connection refused',
      description: ru
        ? 'Адрес доступен, но на указанном порту никто не принимает соединение.'
        : 'The address is reachable, but nothing is accepting connections on the selected port.',
      action: ru ? 'Проверьте порт SSH или remote port сервиса.' : 'Check the SSH port or the service remote port.',
    }
  }

  if (includesAny(normalized, ['no such host', 'nodename nor servname'])) {
    return {
      title: ru ? 'Хост не найден' : 'Host was not found',
      description: ru
        ? 'DNS не смог найти указанный host. Возможно, в адресе опечатка.'
        : 'DNS could not resolve the host. The address may contain a typo.',
      action: ru ? 'Проверьте host в настройках сервера.' : 'Check the host in server settings.',
    }
  }

  if (includesAny(normalized, ['no route to host'])) {
    return {
      title: ru ? 'Нет сетевого маршрута до сервера' : 'No route to host',
      description: ru
        ? 'Сеть не может доставить соединение до сервера. Часто это VPN, фаервол или недоступная приватная сеть.'
        : 'The network cannot route traffic to the server. This is often VPN, firewall, or private network access.',
      action: ru ? 'Проверьте VPN и сетевой доступ.' : 'Check VPN and network access.',
    }
  }

  return {
    title: ru ? 'Ошибка приложения' : 'Application error',
    description: ru
      ? 'Произошла ошибка. Ниже можно открыть технические детали и скопировать их для диагностики.'
      : 'An error occurred. You can open and copy the technical details below for diagnostics.',
  }
}
