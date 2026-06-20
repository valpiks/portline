import { useSearchParams } from 'react-router-dom'

export function useFilesServerRoute() {
  const [searchParams, setSearchParams] = useSearchParams()
  const serverIdParam = searchParams.get('serverId')
  const activeSFTPServerId = serverIdParam ? Number(serverIdParam) : null
  const initialTerminalOpen = searchParams.get('terminal') === '1'

  const setActiveSFTPServerId = (serverId: number | null, options?: { openTerminal?: boolean }) => {
    if (serverId) {
      const nextParams: Record<string, string> = { serverId: String(serverId) }
      if (options?.openTerminal) {
        nextParams.terminal = '1'
      }
      setSearchParams(nextParams)
      return
    }

    setSearchParams({})
  }

  const clearTerminalQuery = () => {
    if (!searchParams.get('terminal')) {
      return
    }

    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('terminal')
    setSearchParams(nextParams)
  }

  return { activeSFTPServerId, clearTerminalQuery, initialTerminalOpen, setActiveSFTPServerId }
}
