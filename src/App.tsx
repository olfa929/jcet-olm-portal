import type { ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { LanguageSwitcher } from './components/LanguageSwitcher'
import { Login } from './pages/auth/Login'
import { Signup } from './pages/auth/Signup'
import { ForgotPassword } from './pages/auth/ForgotPassword'
import { ResetPassword } from './pages/auth/ResetPassword'
import { Home } from './pages/Home'
import { Postes } from './pages/Postes'
import { OrientationTest } from './pages/OrientationTest'
import { Revision } from './pages/Revision'
import { ComingSoon } from './pages/ComingSoon'
import { NotAuthorized } from './pages/NotAuthorized'

function Shell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const { session, profile, signOut } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-jci-blue-100 px-4 py-3">
        <Link to="/" className="font-semibold text-jci-blue-900">
          {t('app.title')}
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm">
          {session && (
            <>
              <Link to="/">{t('nav.home')}</Link>
              <Link to="/postes">{t('nav.postes')}</Link>
              {profile?.role === 'membre' && <Link to="/orientation">{t('nav.orientation')}</Link>}
              <Link to="/revision">{t('nav.revision')}</Link>
              {profile?.role === 'president' && <Link to="/tableau-de-bord">{t('nav.dashboard')}</Link>}
              <button type="button" onClick={signOut} className="text-jci-blue-600 underline">
                {t('nav.logout')}
              </button>
            </>
          )}
          <LanguageSwitcher />
        </nav>
      </header>
      <main className="flex-1">{children}</main>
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
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Home />
                </ProtectedRoute>
              }
            />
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
                  <ComingSoon titleKey="nav.dashboard" />
                </ProtectedRoute>
              }
            />
          </Routes>
        </Shell>
      </BrowserRouter>
    </AuthProvider>
  )
}
