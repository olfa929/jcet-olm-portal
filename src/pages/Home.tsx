import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getStoredLang } from '../lib/i18n'
import { getPosteNom } from '../lib/posteDisplay'
import {
  fetchLatestOrientationRanking,
  fetchPresidentSummary,
  fetchRevisionSummary,
  type PresidentSummary,
  type RevisionSummary,
} from '../lib/homeSummary'
import type { PosteRanking } from '../lib/orientationScoring'
import { BriefcaseIcon, CompassIcon, BookIcon, ChartIcon } from '../components/icons'

function Dashes({ center }: { center?: boolean }) {
  return (
    <div className={`hero-dashes${center ? ' justify-center' : ''}`}>
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  )
}

export function Home() {
  const { t } = useTranslation()
  const { session, profile } = useAuth()
  const navigate = useNavigate()
  const lang = getStoredLang()

  const [revisionSummary, setRevisionSummary] = useState<RevisionSummary | null>(null)
  const [orientationRanking, setOrientationRanking] = useState<PosteRanking[] | null>(null)
  const [presidentSummary, setPresidentSummary] = useState<PresidentSummary | null>(null)

  useEffect(() => {
    if (!session || !profile) return
    void fetchRevisionSummary(session.user.id, lang).then(setRevisionSummary)
    if (profile.role === 'membre') {
      void fetchLatestOrientationRanking(session.user.id).then(setOrientationRanking)
    }
    if (profile.role === 'president') {
      void fetchPresidentSummary().then(setPresidentSummary)
    }
  }, [session, profile, lang])

  if (!session) {
    return (
      <div>
        <div className="hero">
          <div className="hero-inner text-center">
            <h1 className="hero-title text-3xl md:text-4xl">{t('app.title')}</h1>
            <p className="mx-auto mt-4 max-w-xl text-jci-blue-100">{t('home.landing.tagline')}</p>
            <Dashes center />
            <div className="mt-8 flex justify-center gap-3">
              <Link to="/connexion" className="btn-primary btn-arrow bg-white text-jci-blue-700 hover:bg-jci-blue-50">
                {t('home.landing.login')}
              </Link>
              <Link to="/inscription" className="btn-secondary border-white text-white hover:bg-white/10">
                {t('home.landing.signup')}
              </Link>
            </div>
          </div>
        </div>

        <div className="px-4 py-10 md:px-8">
          <div className="panel">
            <div className="panel-inner">
              <h2 className="panel-title text-2xl">{t('home.landing.featuresTitle')}</h2>
              <p className="panel-subtitle mt-2">{t('home.landing.featuresSubtitle')}</p>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="card text-center">
                  <BriefcaseIcon className="mx-auto h-8 w-8 text-jci-blue-700" />
                  <h3 className="mt-3 font-bold text-navy">{t('home.landing.feature.postes.title')}</h3>
                  <p className="mt-1 text-sm text-jci-blue-700">{t('home.landing.feature.postes.desc')}</p>
                </div>
                <div className="card text-center">
                  <CompassIcon className="mx-auto h-8 w-8 text-jci-blue-700" />
                  <h3 className="mt-3 font-bold text-navy">{t('home.landing.feature.orientation.title')}</h3>
                  <p className="mt-1 text-sm text-jci-blue-700">{t('home.landing.feature.orientation.desc')}</p>
                </div>
                <div className="card text-center">
                  <BookIcon className="mx-auto h-8 w-8 text-jci-blue-700" />
                  <h3 className="mt-3 font-bold text-navy">{t('home.landing.feature.revision.title')}</h3>
                  <p className="mt-1 text-sm text-jci-blue-700">{t('home.landing.feature.revision.desc')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const topPoste = orientationRanking ? [...orientationRanking].sort((a, b) => a.rank - b.rank)[0] : null
  const olmPct = revisionSummary ? Math.round((revisionSummary.doneOlm / revisionSummary.totalOlm) * 100) : 0
  const onmPct = revisionSummary ? Math.round((revisionSummary.doneOnm / revisionSummary.totalOnm) * 100) : 0

  return (
    <div>
      <div className="hero">
        <div className="hero-inner">
          <h1 className="hero-title text-2xl md:text-3xl">
            {t('home.welcome', { name: profile?.full_name || profile?.email })}
          </h1>
          <p className="mt-1 text-jci-blue-100">{t(`home.role.${profile?.role}`)}</p>
          <Dashes />

          {revisionSummary && (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-jci-blue-200">{t('home.card.progress.olm')}</p>
                <p className="text-2xl font-extrabold">{olmPct}%</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-jci-blue-200">{t('home.card.progress.onm')}</p>
                <p className="text-2xl font-extrabold">{onmPct}%</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-jci-blue-200">{t('home.card.errors.title')}</p>
                <p className="text-2xl font-extrabold">{revisionSummary.errorCount}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-10 md:px-8">
        <div className="panel">
          <div className="panel-inner grid grid-cols-1 gap-4 md:grid-cols-2">
            {profile?.role === 'membre' && (
              <div className="card">
                <div className="mb-2 flex items-center gap-2">
                  <CompassIcon className="h-5 w-5 text-jci-blue-700" />
                  <h2 className="font-bold text-navy">{t('home.card.orientation.title')}</h2>
                </div>
                {topPoste && (
                  <p className="mb-3 text-sm text-jci-blue-700">
                    {t('home.card.orientation.result', { poste: getPosteNom(topPoste.posteId, lang), pct: topPoste.pct })}
                  </p>
                )}
                <button type="button" onClick={() => navigate('/orientation')} className="btn-primary btn-arrow">
                  {topPoste ? t('home.card.orientation.retryCta') : t('home.card.orientation.cta')}
                </button>
              </div>
            )}

            <div className="card">
              <div className="mb-3 flex items-center gap-2">
                <BookIcon className="h-5 w-5 text-jci-blue-700" />
                <h2 className="font-bold text-navy">{t('home.card.progress.title')}</h2>
              </div>

              {revisionSummary && (
                <div className="mb-4 flex flex-col gap-3">
                  <div>
                    <div className="mb-1 flex justify-between text-sm text-jci-blue-700">
                      <span>{t('home.card.progress.olm')}</span>
                      <span>{t('home.card.progress.questionsCount', { done: revisionSummary.doneOlm, total: revisionSummary.totalOlm })}</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${Math.min(100, olmPct)}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-sm text-jci-blue-700">
                      <span>{t('home.card.progress.onm')}</span>
                      <span>{t('home.card.progress.questionsCount', { done: revisionSummary.doneOnm, total: revisionSummary.totalOnm })}</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${Math.min(100, onmPct)}%` }} />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                {revisionSummary?.lastChapitre && (
                  <button
                    type="button"
                    onClick={() => navigate('/revision', { state: { chapitreId: revisionSummary.lastChapitre!.id } })}
                    className="btn-primary btn-arrow"
                  >
                    {t('home.card.continueRevision')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/revision', { state: { openErrors: true } })}
                  className="btn-secondary"
                >
                  {t('home.card.errors.cta')}
                  {revisionSummary ? ` (${revisionSummary.errorCount})` : ''}
                </button>
              </div>
            </div>

            {profile?.role === 'president' && presidentSummary && (
              <div className="card">
                <div className="mb-2 flex items-center gap-2">
                  <ChartIcon className="h-5 w-5 text-jci-blue-700" />
                  <h2 className="font-bold text-navy">{t('home.card.president.title')}</h2>
                </div>
                <p className="mb-1 text-sm text-jci-blue-700">
                  {t('home.card.president.activeMembers', { active: presidentSummary.activeMembers, total: presidentSummary.totalMembers })}
                </p>
                <p className="mb-3 text-sm text-jci-blue-700">
                  {t('home.card.president.weakChapters', { count: presidentSummary.weakChaptersCount })}
                </p>
                <Link to="/tableau-de-bord" className="btn-primary btn-arrow">
                  {t('home.card.president.cta')}
                </Link>
              </div>
            )}

            <div className="card">
              <div className="mb-2 flex items-center gap-2">
                <BriefcaseIcon className="h-5 w-5 text-jci-blue-700" />
                <h2 className="font-bold text-navy">{t('home.card.postes.title')}</h2>
              </div>
              <p className="mb-3 text-sm text-jci-blue-700">{t('home.card.postes.desc')}</p>
              <Link to="/postes" className="btn-secondary">
                {t('home.card.postes.cta')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
