import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { AuthLayout } from '../../components/AuthLayout'

export function Login() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    setSubmitting(false)
    if (signInError) {
      setError(t('auth.error.generic'))
      return
    }
    navigate('/')
  }

  return (
    <AuthLayout title={t('auth.login.title')}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label>
          <span className="field-label">{t('auth.login.email')}</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field-input"
          />
        </label>
        <label>
          <span className="field-label">{t('auth.login.password')}</span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field-input"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={submitting} className="btn-primary btn-arrow">
          {t('auth.login.submit')}
        </button>
      </form>
      <div className="mt-4 flex flex-col gap-2 text-sm">
        <Link to="/mot-de-passe-oublie" className="text-jci-blue-700 underline">
          {t('auth.login.forgot')}
        </Link>
        <p>
          {t('auth.login.noAccount')}{' '}
          <Link to="/inscription" className="text-jci-blue-700 underline">
            {t('auth.login.goSignup')}
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
