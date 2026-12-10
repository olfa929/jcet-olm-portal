import { useTranslation } from 'react-i18next'
import postesData from '../content/postes.json'
import type { Poste, StatutPoste } from '../types/content'
import { getStoredLang } from '../lib/i18n'

const postes = postesData as Poste[]

const statutBadgeClass: Record<StatutPoste, string> = {
  elu: 'bg-jci-blue-100 text-jci-blue-800',
  designe: 'bg-jci-blue-50 text-jci-blue-700 border border-jci-blue-200',
  de_droit: 'bg-slate-100 text-slate-700 border border-slate-300',
}

export function Postes() {
  const { t } = useTranslation()
  const lang = getStoredLang()

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-2xl font-semibold text-jci-blue-900">{t('postes.title')}</h1>
      <p className="mb-2 text-sm text-jci-blue-700">{t('postes.intro')}</p>
      {lang === 'ar' && (
        <p className="mb-6 rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {t('content.disclaimer.ar')}
        </p>
      )}

      <div className="flex flex-col gap-6">
        {postes.map((poste) => (
          <article key={poste.id} className="rounded-lg border border-jci-blue-100 p-4">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-jci-blue-900">{poste.nom[lang]}</h2>
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${statutBadgeClass[poste.statut]}`}>
                {t(`postes.statut.${poste.statut}`)}
              </span>
            </div>

            {poste.designation && (
              <p className="mb-2 text-sm italic text-jci-blue-700">
                <strong className="font-medium">{t('postes.designation')} — </strong>
                {poste.designation[lang]}
              </p>
            )}

            <p className="mb-2 text-sm text-jci-blue-900">{poste.responsabilites[lang]}</p>

            <p className="mb-2 text-sm text-jci-blue-800">
              <strong className="font-medium">{t('postes.conditions')} — </strong>
              {poste.conditions[lang]}
            </p>

            <p className="text-xs text-jci-blue-500">
              {t('postes.reference')} : {poste.reference[lang]}
            </p>
          </article>
        ))}
      </div>
    </div>
  )
}
