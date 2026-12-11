import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { AuthLayout } from '../../components/AuthLayout'

export function Signup() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    // Le rôle n'est jamais envoyé ici : il est déterminé côté base de données
    // à partir de la table invite_codes, par le trigger sur auth.users.
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          invite_code: inviteCode.trim(),
        },
      },
    })

    setSubmitting(false)

    if (signUpError) {
      // Message volontairement générique : on ne révèle jamais si un email
      // ou un code particulier existe, est déjà utilisé, ou est invalide.
      setError(t('auth.error.invite_invalid'))
      return
    }

    navigate('/connexion', { state: { signupSuccess: true } })
  }

  return (
    <AuthLayout title={t('auth.signup.title')}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label>
          <span className="field-label">{t('auth.signup.fullName')}</span>
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="field-input" />
        </label>
        <label>
          <span className="field-label">{t('auth.signup.email')}</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field-input"
          />
        </label>
        <label>
          <span className="field-label">{t('auth.signup.password')}</span>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field-input"
          />
        </label>
        <label>
          <span className="field-label">{t('auth.signup.inviteCode')}</span>
          <input required value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} className="field-input" />
          <span className="mt-1 block text-xs text-jci-blue-600">{t('auth.signup.inviteCode.help')}</span>
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={submitting} className="btn-primary btn-arrow">
          {t('auth.signup.submit')}
        </button>
      </form>
      <p className="mt-4 text-sm">
        {t('auth.signup.haveAccount')}{' '}
        <Link to="/connexion" className="text-jci-blue-700 underline">
          {t('auth.signup.goLogin')}
        </Link>
      </p>
    </AuthLayout>
  )
}
