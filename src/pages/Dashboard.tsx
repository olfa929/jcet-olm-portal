import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getStoredLang } from '../lib/i18n'
import { buildMemberStats, fetchMembres, type MemberStats } from '../lib/dashboardData'
import { POSTES_CIBLES } from '../lib/orientationScoring'
import { getPosteNom } from '../lib/posteDisplay'
import type { PosteCible } from '../types/content'

export function Dashboard() {
  const { t } = useTranslation()
  const lang = getStoredLang()
  const [stats, setStats] = useState<MemberStats[] | null>(null)

  useEffect(() => {
    void fetchMembres().then(async (membres) => {
      const result = await buildMemberStats(membres, lang)
      setStats(result)
    })
  }, [lang])

  if (!stats) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-jci-blue-600">{t('dashboard.loading')}</p>
      </div>
    )
  }

  const pctFor = (member: MemberStats, posteId: PosteCible): number | null =>
    member.orientationRanking?.find((r) => r.posteId === posteId)?.pct ?? null

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-1 text-2xl font-semibold text-jci-blue-900">{t('dashboard.title')}</h1>
      <p className="mb-6 text-sm text-jci-blue-600">{t('dashboard.subtitle')}</p>

      {stats.length === 0 ? (
        <p className="text-jci-blue-600">{t('dashboard.noMembers')}</p>
      ) : (
        <>
          <div className="mb-10 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-jci-blue-200 text-jci-blue-700">
                  <th className="py-2 pe-3">{t('dashboard.table.member')}</th>
                  <th className="py-2 pe-3">{t('dashboard.table.questionsDone')}</th>
                  <th className="py-2 pe-3">{t('dashboard.table.olmRate')}</th>
                  <th className="py-2 pe-3">{t('dashboard.table.onmRate')}</th>
                  <th className="py-2 pe-3">{t('dashboard.table.weakChapters')}</th>
                  <th className="py-2 pe-3">{t('dashboard.table.lastActivity')}</th>
                  <th className="py-2 pe-3">{t('dashboard.recommendation.title')}</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((m) => (
                  <tr key={m.userId} className="border-b border-jci-blue-100 align-top text-jci-blue-900">
                    <td className="py-2 pe-3 font-medium">{m.fullName || m.email}</td>
                    <td className="py-2 pe-3">{m.questionsFaites}</td>
                    <td className="py-2 pe-3">{m.tauxReussiteOlm ?? t('dashboard.table.noData')}{m.tauxReussiteOlm !== null && '%'}</td>
                    <td className="py-2 pe-3">{m.tauxReussiteOnm ?? t('dashboard.table.noData')}{m.tauxReussiteOnm !== null && '%'}</td>
                    <td className="py-2 pe-3">
                      {m.chapitresFaibles.length === 0 ? (
                        t('dashboard.weakChapter.none')
                      ) : (
                        <ul className="list-inside list-disc">
                          {m.chapitresFaibles.map((c) => (
                            <li key={c.chapitreId}>
                              {c.titre} ({c.taux}%)
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="py-2 pe-3">
                      {m.derniereActivite
                        ? new Date(m.derniereActivite).toLocaleDateString(lang === 'ar' ? 'ar-TN' : 'fr-FR')
                        : t('dashboard.table.noData')}
                    </td>
                    <td className="py-2 pe-3">
                      {!m.orientationRanking ? (
                        t('dashboard.recommendation.none')
                      ) : (
                        <ul className="list-inside list-disc">
                          {[...m.orientationRanking]
                            .sort((a, b) => a.rank - b.rank)
                            .map((r) => (
                              <li key={r.posteId}>
                                {getPosteNom(r.posteId, lang)} — {r.pct}%
                              </li>
                            ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mb-3 text-lg font-semibold text-jci-blue-900">{t('dashboard.summaryTable.title')}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-jci-blue-200 text-jci-blue-700">
                  <th className="py-2 pe-3">{t('dashboard.table.member')}</th>
                  {POSTES_CIBLES.map((p) => (
                    <th key={p} className="py-2 pe-3">
                      {getPosteNom(p, lang)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.map((m) => (
                  <tr key={m.userId} className="border-b border-jci-blue-100 text-jci-blue-900">
                    <td className="py-2 pe-3 font-medium">{m.fullName || m.email}</td>
                    {POSTES_CIBLES.map((p) => {
                      const pct = pctFor(m, p)
                      return (
                        <td key={p} className="py-2 pe-3">
                          {pct === null ? t('dashboard.table.noData') : `${pct}%`}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
