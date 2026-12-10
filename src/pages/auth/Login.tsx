import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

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
    <div className="mx-auto max-w-sm px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold text-jci-blue-900">{t('auth.login.title')}</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          {t('auth.login.email')}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded border border-jci-blue-200 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t('auth.login.password')}
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded border border-jci-blue-200 px-3 py-2"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-jci-blue-700 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          {t('auth.login.submit')}
        </button>
      </form>
      <div className="mt-4 flex flex-col gap-2 text-sm">
        <Link to="/mot-de-passe-oublie" className="text-jci-blue-600 underline">
          {t('auth.login.forgot')}
        </Link>
        <p>
          {t('auth.login.noAccount')}{' '}
          <Link to="/inscription" className="text-jci-blue-600 underline">
            {t('auth.login.goSignup')}
          </Link>
        </p>
      </div>
    </div>
  )
}
