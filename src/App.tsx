import type { ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { LanguageSwitcher } from './components/LanguageSwitcher'
import { BottomNav } from './components/BottomNav'
import { Footer } from './components/Footer'
import { Login } from './pages/auth/Login'
import { Signup } from './pages/auth/Signup'
import { ForgotPassword } from './pages/auth/ForgotPassword'
import { ResetPassword } from './pages/auth/ResetPassword'
import { Home } from './pages/Home'
import { Postes } from './pages/Postes'
import { OrientationTest } from './pages/OrientationTest'
import { Revision } from './pages/Revision'
import { Dashboard } from './pages/Dashboard'
import { NotAuthorized } from './pages/NotAuthorized'

function Shell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const { session, profile, signOut } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-10 border-b border-jci-blue-100 bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="text-lg font-extrabold text-navy">
            {t('app.title')}
          </Link>
          <nav className="flex flex-wrap items-center gap-6 text-sm font-medium">
            {session && (
              <>
                <Link to="/" className="hidden text-jci-blue-900 hover:text-jci-blue-700 md:inline">
                  {t('nav.home')}
                </Link>
                <Link to="/postes" className="hidden text-jci-blue-900 hover:text-jci-blue-700 md:inline">
                  {t('nav.postes')}
                </Link>
                {profile?.role === 'membre' && (
                  <Link to="/orientation" className="hidden text-jci-blue-900 hover:text-jci-blue-700 md:inline">
                    {t('nav.orientation')}
                  </Link>
                )}
                <Link to="/revision" className="hidden text-jci-blue-900 hover:text-jci-blue-700 md:inline">
                  {t('nav.revision')}
                </Link>
                {profile?.role === 'president' && (
                  <Link to="/tableau-de-bord" className="hidden text-jci-blue-900 hover:text-jci-blue-700 md:inline">
                    {t('nav.dashboard')}
                  </Link>
                )}
              </>
            )}
            <LanguageSwitcher />
            {session ? (
              <button type="button" onClick={signOut} className="btn-primary">
                {t('nav.logout')}
              </button>
            ) : (
              <Link to="/connexion" className="btn-primary">
                {t('home.landing.login')}
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="page-content flex-1">{children}</main>
      <Footer />
      <BottomNav />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Shell>
          <Routes>
            <Route path="/connexion" element={<Login />} />
            <Route path="/inscription" element={<Signup />} />
            <Route path="/mot-de-passe-oublie" element={<ForgotPassword />} />
            <Route path="/reinitialiser-mot-de-passe" element={<ResetPassword />} />
            <Route path="/non-autorise" element={<NotAuthorized />} />
            <Route path="/" element={<Home />} />
            <Route
              path="/postes"
              element={
                <ProtectedRoute>
                  <Postes />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orientation"
              element={
                <ProtectedRoute allowedRoles={['membre']}>
                  <OrientationTest />
                </ProtectedRoute>
              }
            />
            <Route
              path="/revision"
              element={
                <ProtectedRoute>
                  <Revision />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tableau-de-bord"
              element={
                <ProtectedRoute allowedRoles={['president']}>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
          </Routes>
        </Shell>
      </BrowserRouter>
    </AuthProvider>
  )
}
