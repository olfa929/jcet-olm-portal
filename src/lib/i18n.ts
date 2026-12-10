import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import fr from '../locales/fr/common.json'
import ar from '../locales/ar/common.json'
import type { Lang } from '../types/db'

const STORAGE_KEY = 'jcet_lang'

export function getStoredLang(): Lang {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'ar' ? 'ar' : 'fr'
}

export function applyDocumentDirection(lang: Lang) {
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
}

export function setLang(lang: Lang) {
  localStorage.setItem(STORAGE_KEY, lang)
  applyDocumentDirection(lang)
  void i18n.changeLanguage(lang)
}

const initialLang = getStoredLang()
applyDocumentDirection(initialLang)

void i18n.use(initReactI18next).init({
  resources: {
    fr: { common: fr },
    ar: { common: ar },
  },
  lng: initialLang,
  fallbackLng: 'fr',
  defaultNS: 'common',
  interpolation: { escapeValue: false },
})

export default i18n
