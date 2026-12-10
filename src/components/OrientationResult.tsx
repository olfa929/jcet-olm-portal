import { useTranslation } from 'react-i18next'
import type { PosteRanking } from '../lib/orientationScoring'
import { getPosteNom } from '../lib/posteDisplay'
import { getStoredLang } from '../lib/i18n'

export function OrientationResult({ ranking }: { ranking: PosteRanking[] }) {
  const { t } = useTranslation()
  const lang = getStoredLang()
  const sorted = [...ranking].sort((a, b) => a.rank - b.rank)

  return (
    <div className="flex flex-col gap-3">
      {sorted.map((r) => (
        <div
          key={r.posteId}
          className="flex items-center justify-between rounded-lg border border-jci-blue-100 px-4 py-3"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-jci-blue-700 text-sm font-semibold text-white">
              {r.rank}
            </span>
            <span className="font-medium text-jci-blue-900">{getPosteNom(r.posteId, lang)}</span>
            {r.exAequo && (
              <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                {t('orientation.result.exAequo')}
              </span>
            )}
          </div>
          <span className="text-lg font-semibold text-jci-blue-700">{r.pct}%</span>
        </div>
      ))}
      <p className="mt-2 text-xs text-jci-blue-500">{t('orientation.result.disclaimer')}</p>
    </div>
  )
}
