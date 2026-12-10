import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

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
    <div className="mx-auto max-w-sm px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold text-jci-blue-900">{t('auth.signup.title')}</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          {t('auth.signup.fullName')}
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded border border-jci-blue-200 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t('auth.signup.email')}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded border border-jci-blue-200 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t('auth.signup.password')}
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded border border-jci-blue-200 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t('auth.signup.inviteCode')}
          <input
            required
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            className="rounded border border-jci-blue-200 px-3 py-2"
          />
          <span className="text-xs text-jci-blue-600">{t('auth.signup.inviteCode.help')}</span>
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-jci-blue-700 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          {t('auth.signup.submit')}
        </button>
      </form>
      <p className="mt-4 text-sm">
        {t('auth.signup.haveAccount')}{' '}
        <Link to="/connexion" className="text-jci-blue-600 underline">
          {t('auth.signup.goLogin')}
        </Link>
      </p>
    </div>
  )
}
