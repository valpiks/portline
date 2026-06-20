import { Terminal } from 'xterm'

export function writeTerminalOutput(term: Terminal, payload: unknown) {
  if (payload == null) {
    return
  }

  if (payload instanceof Uint8Array) {
    term.write(payload)
    return
  }

  if (Array.isArray(payload)) {
    term.write(Uint8Array.from(payload))
    return
  }

  if (typeof payload === 'string') {
    if (payload.length === 0) {
      return
    }

    try {
      const binary = atob(payload)
      const bytes = new Uint8Array(binary.length)
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index)
      }
      term.write(bytes)
      return
    } catch {
      term.write(payload)
    }
  }
}
