import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'

export function Home() {
  const { t } = useTranslation()
  const { profile } = useAuth()

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-4 text-2xl font-semibold text-jci-blue-900">{t('app.title')}</h1>
      <p className="text-jci-blue-800">{t('home.welcome')}</p>
      {profile && (
        <p className="mt-4 text-sm text-jci-blue-600">
          {profile.full_name} — {t(`home.role.${profile.role}`)}
        </p>
      )}
    </div>
  )
}
