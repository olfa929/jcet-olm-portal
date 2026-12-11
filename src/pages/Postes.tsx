import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import postesData from '../content/postes.json'
import type { Poste, StatutPoste } from '../types/content'
import { getStoredLang } from '../lib/i18n'

const postes = postesData as Poste[]

const statutBadgeClass: Record<StatutPoste, string> = {
  elu: 'badge-info',
  designe: 'badge bg-jci-blue-100 text-jci-blue-800',
  de_droit: 'badge bg-slate-100 text-slate-700',
}

const STOPWORDS = new Set(['de', 'du', 'des', 'et', 'la', 'le', "l'", 'à', 'au', 'aux'])

function initials(nameFr: string): string {
  const words = nameFr.split(/[\s-]+/).filter((w) => w && !STOPWORDS.has(w.toLowerCase()))
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

export function Postes() {
  const { t } = useTranslation()
  const lang = getStoredLang()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = postes.find((p) => p.id === selectedId) ?? null

  return (
    <div>
      <div className="hero">
        <div className="hero-inner">
          <h1 className="hero-title text-2xl md:text-3xl">{t('postes.title')}</h1>
          <p className="mt-3 max-w-2xl text-jci-blue-100">{t('postes.intro')}</p>
          <div className="hero-dashes">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>

      <div className="px-4 py-10 md:px-8">
        <div className="panel">
          <div className="panel-inner">
            {lang === 'ar' && (
              <p className="mb-6 rounded bg-amber-50 px-3 py-2 text-center text-sm text-amber-800">
                {t('content.disclaimer.ar')}
              </p>
            )}

            {!selected ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                {postes.map((poste) => (
                  <button
                    key={poste.id}
                    type="button"
                    onClick={() => setSelectedId(poste.id)}
                    className="card flex flex-col items-center gap-2 text-center hover:border-jci-blue-300"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-jci-blue-700 text-lg font-extrabold text-white">
                      {initials(poste.nom.fr)}
                    </span>
                    <h2 className="font-bold text-navy">{poste.nom[lang]}</h2>
                    <span className={statutBadgeClass[poste.statut]}>{t(`postes.statut.${poste.statut}`)}</span>
                    <span className="mt-1 text-sm font-medium text-jci-blue-700">{t('postes.viewDetail')}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mx-auto max-w-2xl">
                <button type="button" onClick={() => setSelectedId(null)} className="btn-ghost mb-4 !px-0">
                  {t('revision.back')}
                </button>

                <div className="card">
                  <div className="mb-3 flex flex-wrap items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-jci-blue-700 text-base font-extrabold text-white">
                      {initials(selected.nom.fr)}
                    </span>
                    <h2 className="text-xl font-bold text-navy">{selected.nom[lang]}</h2>
                    <span className={statutBadgeClass[selected.statut]}>{t(`postes.statut.${selected.statut}`)}</span>
                  </div>

                  {selected.designation && (
                    <p className="mb-3 text-sm italic text-jci-blue-700">
                      <strong className="font-medium">{t('postes.designation')} — </strong>
                      {selected.designation[lang]}
                    </p>
                  )}

                  <p className="mb-3 text-sm text-jci-blue-900">{selected.responsabilites[lang]}</p>

                  <p className="mb-3 text-sm text-jci-blue-800">
                    <strong className="font-medium">{t('postes.conditions')} — </strong>
                    {selected.conditions[lang]}
                  </p>

                  <p className="text-xs text-jci-blue-500">
                    {t('postes.reference')} : {selected.reference[lang]}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
