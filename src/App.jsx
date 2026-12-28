import { useEffect, useState } from 'react'
import LandingPage from './components/LandingPage'
import AdminLogin from './components/AdminLogin'
import AdminDashboard from './admin/AdminDashboard'
import { OWNER_KEY, loadState, saveState, publicSnapshot } from './utils/storage'

const prefersDark = () => {
  const saved = localStorage.getItem('lotus-theme')
  return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
}

export default function App() {
  const [view, setView] = useState('landing') // 'landing' | 'login' | 'dashboard'
  const [state, setState] = useState(loadState)
  const [published, setPublished] = useState(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [dark, setDark] = useState(prefersDark)

  useEffect(() => { setSaveFailed(!saveState(state)) }, [state])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  useEffect(() => { window.scrollTo(0, 0) }, [view])

  // Visitors see the owner's published snapshot. The owner's browser shows live local data.
  useEffect(() => {
    fetch('./data/site.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data?.details && Array.isArray(data.gallery) && Array.isArray(data.availability) && setPublished(data))
      .catch(() => {})
  }, [])

  const toggleTheme = () => {
    localStorage.setItem('lotus-theme', dark ? 'light' : 'dark')
    setDark(!dark)
  }
  const theme = { dark, onToggle: toggleTheme }
  const isOwner = localStorage.getItem(OWNER_KEY) === 'yes'

  if (view === 'login') {
    return <AdminLogin onBack={() => setView('landing')} onSuccess={() => { localStorage.setItem(OWNER_KEY, 'yes'); setView('dashboard') }} />
  }
  if (view === 'dashboard') {
    return (
      <AdminDashboard state={state} setState={setState} theme={theme} saveFailed={saveFailed}
        onView={() => setView('landing')} onLogout={() => setView('landing')} />
    )
  }
  const site = !isOwner && published ? published : publicSnapshot(state)
  return <LandingPage site={site} theme={theme} onAdmin={() => setView('login')} />
}
