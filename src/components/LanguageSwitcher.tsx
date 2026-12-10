import { useTranslation } from 'react-i18next'
import { setLang, getStoredLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import type { Lang } from '../types/db'

export function LanguageSwitcher() {
  const { t } = useTranslation()
  const { session, refreshProfile } = useAuth()

  const choose = async (lang: Lang) => {
    setLang(lang)
    if (session) {
      await supabase.from('profiles').update({ lang_pref: lang }).eq('id', session.user.id)
      await refreshProfile()
    }
  }

  const current = getStoredLang()

  return (
    <div className="flex gap-2 text-sm">
      <button
        type="button"
        onClick={() => choose('fr')}
        className={`rounded px-2 py-1 ${current === 'fr' ? 'bg-jci-blue-700 text-white' : 'text-jci-blue-700'}`}
      >
        {t('lang.fr')}
      </button>
      <button
        type="button"
        onClick={() => choose('ar')}
        className={`rounded px-2 py-1 ${current === 'ar' ? 'bg-jci-blue-700 text-white' : 'text-jci-blue-700'}`}
      >
        {t('lang.ar')}
      </button>
    </div>
  )
}
