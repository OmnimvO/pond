
import { useEffect, useState } from 'react'
import {
  House,
  Sparkles,
  ChartNoAxesColumnIncreasing,
  Library,
  Settings,
  Menu,
  X,
  CalendarDays,
  ChevronDown,
  LogOut,
  UserRound,
} from 'lucide-react'
import HomePage from './pages/HomePage'
import AuthPage from './pages/AuthPage'
import AIStudioPage from './pages/AIStudioPage'
import StudySessionPage from './pages/StudySessionPage'
import LibraryPage from './pages/LibraryPage'
import MyProgressPage from './pages/MyProgressPage'
import SettingsPage from './pages/SettingsPage'
import ProfilePage from './pages/ProfilePage'
import FeaturePage from './components/FeaturePage'
import { useAuth } from './context/AuthContext'
import type { GeneratedMaterialResponse } from './services/materialsApi'
import { SESSION_EXPIRED_EVENT } from './services/materialsApi'
import './App.css'

const navigation = [
  { label: 'Home', icon: House },
  { label: 'Study Builder', icon: Sparkles },
  { label: 'My Library', icon: Library },
  { label: 'My Progress', icon: ChartNoAxesColumnIncreasing },
]

function App() {
  const { user, loading, logout } = useAuth()

  const [activePage, setActivePage] = useState('Home')
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [generatedMaterial, setGeneratedMaterial] =
    useState<GeneratedMaterialResponse | null>(null)
  const [flashcardTimerDuration, setFlashcardTimerDuration] = useState(15)
  const [defaultTimerDuration, setDefaultTimerDuration] = useState(() => {
  const savedDuration = Number(
    localStorage.getItem('pond-default-flashcard-timer')
  )

  return [10, 15, 20, 30, 45, 60].includes(savedDuration)
    ? savedDuration
    : 15
})

useEffect(() => {
  localStorage.setItem(
    'pond-default-flashcard-timer',
    String(defaultTimerDuration)
  )
}, [defaultTimerDuration])

  const [sessionReturnPage, setSessionReturnPage] = useState('AI Studio')

  const handleNavigate = (page: string) => {
    setActivePage(page === 'Study Builder' ? 'AI Studio' : page)
    setMenuOpen(false)
  }

  const handleStudySession = (
    material: GeneratedMaterialResponse,
    timerDuration: number
  ) => {
    setGeneratedMaterial(material)
    setFlashcardTimerDuration(timerDuration)
    setSessionReturnPage('AI Studio')
    setActivePage('Study Session')
    setMenuOpen(false)
  }

  const handleLibraryStudySession = (
    material: GeneratedMaterialResponse,
    timerDuration: number
  ) => {
    setGeneratedMaterial(material)
    setFlashcardTimerDuration(timerDuration)
    setSessionReturnPage('My Library')
    setActivePage('Study Session')
    setMenuOpen(false)
  }

  const handleBackToAIStudio = () => {
    setActivePage(sessionReturnPage)
  }

  const handleLogout = () => {
    logout()
    setActivePage('Home')
    setGeneratedMaterial(null)
    setMenuOpen(false)
  }

    useEffect(() => {
    const handleSessionExpired = () => {
      logout()
      setActivePage('Home')
      setGeneratedMaterial(null)
      setMenuOpen(false)
      setProfileMenuOpen(false)
    }

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      handleSessionExpired
    )

    return () => {
      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpired
      )
    }
  }, [logout])

  if (loading) {
    return (
      <div className="auth-loading">
        <div className="auth-loading-frog">🐸</div>
        <p>Preparing your learning space...</p>
      </div>
    )
  }

  if (!user) {
    return <AuthPage />
  }

  const userInitial = user.name.trim().charAt(0).toUpperCase() || 'L'

  const pageTitle =
    activePage === 'AI Studio'
      ? 'Study Builder'
      : activePage

  const currentDate = new Date().toLocaleDateString('en-PH', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="app-container">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mascot">🐸</div>
          <div>
            <h1>P.O.N.D.</h1>
            <span>Learn. Explore. Grow.</span>
          </div>
          <button
            className="close-menu"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-section">
          <span className="sidebar-label">MENU</span>
          <nav className="navigation">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive =
                activePage === item.label ||
                (item.label === 'Study Builder' && activePage === 'AI Studio') ||
                (item.label === 'Study Builder' && activePage === 'Study Session')

              return (
                <button
                  key={item.label}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleNavigate(item.label)}
                >
                  <Icon size={20} strokeWidth={2} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="mascot-card">
            <div className="mascot-card-frog">🐸</div>
            <h3>Keep growing!</h3>
            <p>Every little step counts. You've got this!</p>
          </div>

          <button
            className={`nav-item settings-link ${activePage === 'Settings' ? 'active' : ''}`}
            onClick={() => handleNavigate('Settings')}
          >
            <Settings size={20} />
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="sidebar-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={23} />
            </button>
            <h2 className="topbar-page-title">{pageTitle}</h2>
          </div>

          <div className="topbar-right">
            <div className="topbar-date">
              <CalendarDays size={17} />
              <span>{currentDate}</span>
            </div>

            <div className="profile-menu-container">
              <button
                className="topbar-profile"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                aria-expanded={profileMenuOpen}
                aria-label="Open profile menu"
              >
                <div className="topbar-avatar">{userInitial}</div>
                <div className="topbar-profile-info">
                  <strong>{user.name}</strong>
                  <span>My Account</span>
                </div>
                <ChevronDown size={16} />
              </button>

              {profileMenuOpen && (
                <div className="profile-dropdown">
                  <div className="profile-dropdown-info">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                  <button
                    className="profile-dropdown-account"
                    onClick={() => {
                      setProfileMenuOpen(false)
                      handleNavigate('Profile & Account')
                    }}
                  >
                    <UserRound size={17} />
                    <span>Profile & Account</span>
                  </button>
                  <button
                    className="profile-dropdown-logout"
                    onClick={() => {
                      setProfileMenuOpen(false)
                      handleLogout()
                    }}
                  >
                    <LogOut size={17} />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {activePage === 'Home' ? (
          <HomePage onNavigate={handleNavigate} />
        ) : activePage === 'AI Studio' ? (
          <AIStudioPage
          onStudySession={handleStudySession}
          defaultTimerDuration={defaultTimerDuration}
        />
        ) : activePage === 'My Library' ? (
          <LibraryPage onStudySession={handleLibraryStudySession} />
        ) : activePage === 'My Progress' ? (
          <MyProgressPage onNavigate={handleNavigate} />
        ) : activePage === 'Profile & Account' ? (
          <ProfilePage user={user} />
        ) : activePage === 'Settings' ? (
          <SettingsPage
            defaultTimerDuration={defaultTimerDuration}
            onTimerDurationChange={setDefaultTimerDuration}
            onResetPreferences={() => setDefaultTimerDuration(15)}
          />
        ) : activePage === 'Study Session' && generatedMaterial ? (
          <StudySessionPage
            material={generatedMaterial}
            timerDuration={flashcardTimerDuration}
            onBack={handleBackToAIStudio}
          />
        ) : (
          <FeaturePage page={activePage} />
        )}
      </main>
    </div>
  )
}

export default App
