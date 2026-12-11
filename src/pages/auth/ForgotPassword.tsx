import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { supabase } from '../../lib/supabase'
import { AuthLayout } from '../../components/AuthLayout'

export function ForgotPassword() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reinitialiser-mot-de-passe`,
    })
    setSubmitting(false)
    // On affiche toujours le même message, que l'email existe ou non.
    setSent(true)
  }

  return (
    <AuthLayout title={t('auth.login.forgot')}>
      {sent ? (
        <p className="text-sm text-jci-blue-800">{t('auth.forgot.sent')}</p>
      ) : (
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
          <button type="submit" disabled={submitting} className="btn-primary btn-arrow">
            {t('auth.forgot.submit')}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
