import { StrictMode, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { LandingPage } from './components/LandingPage'
import { NotFound } from './components/NotFound'
import { ToastContainer } from './components/ToastContainer'
import { validCycle, periodDates } from './utils/calculator'
import { migrateLegacyStorage, useAppStore } from './store'
import './index.css'
import './forms.css'

migrateLegacyStorage()
const saved = useAppStore.getState()
if (saved.authMode === 'guest' && saved.userProfile) {
  saved.archiveCurrentAccount()
  useAppStore.setState({ authMode: 'unauthenticated' })
}
if (validCycle(saved) && saved.authMode !== 'guest') {
  const dates = periodDates([...saved.pastPeriodDates, saved.lastPeriodDate])
  useAppStore.setState({
    ...dates,
    userProfile: saved.userProfile
      ? { ...saved.userProfile, lastPeriodDate: dates.lastPeriodDate }
      : null,
  })
}
export function Root() {
  const themeMode = useAppStore((state) => state.themeMode)
  const authMode = useAppStore((state) => state.authMode)

  // If they are already authenticated or a guest, default to showing the app
  const [showApp, setShowApp] = useState(authMode !== 'unauthenticated')
  const [showNotFound, setShowNotFound] = useState(
    () =>
      !['/', '/index.html'].includes(location.pathname) ||
      /404|nf=1|notfound/.test(location.search),
  )

  useEffect(() => {
    const resolvedTheme = themeMode
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.style.colorScheme = resolvedTheme
  }, [themeMode])

  useEffect(() => {
    const loader = document.getElementById('aura-load')
    if (!loader) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      loader.remove()
      return
    }
    const timer = window.setTimeout(
      () => {
        loader.classList.add('ready')
        window.setTimeout(() => loader.remove(), 260)
      },
      Math.max(0, 1100 - performance.now()),
    )
    return () => window.clearTimeout(timer)
  }, [])

  const navigateToApp = () => {
    window.scrollTo(0, 0)
    setShowApp(true)
    setShowNotFound(false)
  }

  const handleNotFoundGoHome = () => {
    setShowNotFound(false)
    setShowApp(false)
    // Clean path
    if (window.history) {
      window.history.replaceState({}, document.title, '/')
    }
  }

  if (showNotFound) {
    return (
      <>
        <NotFound onGoHome={handleNotFoundGoHome} />
        <ToastContainer />
      </>
    )
  }

  if (showApp) {
    return (
      <>
        <App
          onGoHome={() => {
            window.scrollTo(0, 0)
            setShowApp(false)
          }}
        />
        <ToastContainer />
      </>
    )
  }

  return (
    <>
      <LandingPage onGoToApp={navigateToApp} />
      <ToastContainer />
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
