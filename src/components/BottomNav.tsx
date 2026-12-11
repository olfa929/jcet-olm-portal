import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { ComponentType, SVGProps } from 'react'
import { useAuth } from '../context/AuthContext'
import { HomeIcon, BriefcaseIcon, CompassIcon, BookIcon, ChartIcon } from './icons'

interface NavItem {
  to: string
  labelKey: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}

export function BottomNav() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const location = useLocation()

  const items: NavItem[] = [
    { to: '/', labelKey: 'nav.home', Icon: HomeIcon },
    { to: '/postes', labelKey: 'nav.postes', Icon: BriefcaseIcon },
    ...(profile?.role === 'membre' ? [{ to: '/orientation', labelKey: 'nav.orientation', Icon: CompassIcon }] : []),
    { to: '/revision', labelKey: 'nav.revision', Icon: BookIcon },
    ...(profile?.role === 'president' ? [{ to: '/tableau-de-bord', labelKey: 'nav.dashboard', Icon: ChartIcon }] : []),
  ]

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-jci-blue-100 bg-white md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label={t('nav.mobileLabel')}
    >
      {items.map(({ to, labelKey, Icon }) => {
        const active = location.pathname === to
        return (
          <Link
            key={to}
            to={to}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${
              active ? 'text-jci-blue-700' : 'text-jci-blue-400'
            }`}
            aria-current={active ? 'page' : undefined}
          >
            <Icon className="h-5 w-5" />
            <span>{t(labelKey)}</span>
          </Link>
        )
      })}
    </nav>
  )
}
