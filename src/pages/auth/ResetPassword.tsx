import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { AuthLayout } from '../../components/AuthLayout'

export function ResetPassword() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setSubmitting(false)
    if (updateError) {
      setError(t('auth.error.generic'))
      return
    }
    navigate('/connexion')
  }

  return (
    <AuthLayout title={t('auth.reset.title')}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label>
          <span className="field-label">{t('auth.reset.newPassword')}</span>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field-input"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={submitting} className="btn-primary btn-arrow">
          {t('auth.reset.submit')}
        </button>
      </form>
    </AuthLayout>
  )
}
