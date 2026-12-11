import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function Footer() {
  const { t } = useTranslation()
  const { session, profile } = useAuth()

  return (
    <footer className="mt-auto border-t border-jci-blue-100 bg-footer">
      <div className="mx-auto max-w-[1200px] px-6 py-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-navy">{t('footer.menu')}</h3>
            <ul className="flex flex-col gap-2 text-sm text-jci-blue-800">
              <li>
                <Link to="/" className="hover:text-jci-blue-700">
                  {t('nav.home')}
                </Link>
              </li>
              <li>
                <Link to="/postes" className="hover:text-jci-blue-700">
                  {t('nav.postes')}
                </Link>
              </li>
              {session && profile?.role === 'membre' && (
                <li>
                  <Link to="/orientation" className="hover:text-jci-blue-700">
                    {t('nav.orientation')}
                  </Link>
                </li>
              )}
              {session && profile?.role === 'president' && (
                <li>
                  <Link to="/tableau-de-bord" className="hover:text-jci-blue-700">
                    {t('nav.dashboard')}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-navy">{t('footer.revision')}</h3>
            <ul className="flex flex-col gap-2 text-sm text-jci-blue-800">
              <li>
                <Link to="/revision" className="hover:text-jci-blue-700">
                  {t('footer.revision.olm')}
                </Link>
              </li>
              <li>
                <Link to="/revision" className="hover:text-jci-blue-700">
                  {t('footer.revision.onm')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm text-jci-blue-800">{t('footer.disclaimer')}</p>
          </div>
        </div>

        <p className="mt-8 text-xs text-jci-blue-500">{t('footer.copyright')}</p>
      </div>
    </footer>
  )
}
