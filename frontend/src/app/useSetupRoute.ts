import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AppPage, pagePaths, setupPath } from '../components/layout/AppShell'
import { getInitialSetupCompleted, markSetupCompleted } from './setupStorage'

export function useSetupRoute() {
  const navigate = useNavigate()
  const location = useLocation()
  const [, setSetupCompleted] = useState(getInitialSetupCompleted)
  const [setupOpen, setSetupOpen] = useState(() => !getInitialSetupCompleted())

  useEffect(() => {
    if (location.pathname === setupPath) {
      setSetupOpen(true)
      navigate(pagePaths.dashboard, { replace: true })
    }
  }, [location.pathname, navigate])

  const completeSetup = () => {
    markSetupCompleted()
    setSetupCompleted(true)
    setSetupOpen(false)
    if (location.pathname === setupPath) {
      navigate(pagePaths.servers, { replace: true })
    }
  }

  const navigateFromSetup = (page: AppPage) => {
    navigate(pagePaths[page])
  }

  const openSetup = () => setSetupOpen(true)

  return { completeSetup, navigateFromSetup, openSetup, setupOpen }
}
