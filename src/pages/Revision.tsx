import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getStoredLang } from '../lib/i18n'
import { chapitresFor, questionById, questionsForChapitre, revisionChapitres } from '../lib/revisionContent'
import { fetchErrorQuestionIds } from '../lib/revisionProgressStore'
import { QuestionRunner } from '../components/revision/QuestionRunner'
import type { Reglement, RevisionQuestion } from '../types/revision'

type Mode = 'list' | 'qcm' | 'texte_libre' | 'erreurs'

interface RevisionNavState {
  chapitreId?: string
  openErrors?: boolean
}

export function Revision() {
  const { t } = useTranslation()
  const { profile, session } = useAuth()
  const location = useLocation()
  const lang = getStoredLang()
  const isPresident = profile?.role === 'president'

  const navState = location.state as RevisionNavState | null
  const initialChapitre = navState?.chapitreId ? revisionChapitres.find((c) => c.id === navState.chapitreId) : undefined

  const [reglement, setReglement] = useState<Reglement>(initialChapitre?.reglement ?? 'olm')
  const [selectedChapitreId, setSelectedChapitreId] = useState<string | null>(initialChapitre?.id ?? null)
  const [showAllOnm, setShowAllOnm] = useState(!!initialChapitre && initialChapitre.reglement === 'onm')
  const [mode, setMode] = useState<Mode>('list')
  const [erreurQuestions, setErreurQuestions] = useState<RevisionQuestion[] | null>(null)

  const switchReglement = (next: Reglement) => {
    setReglement(next)
    setSelectedChapitreId(null)
    setMode('list')
  }

  const chapitres = chapitresFor(reglement)
  const visibleChapitres =
    reglement === 'onm' && !isPresident && !showAllOnm ? chapitres.filter((c) => c.essentiel) : chapitres

  const selectedChapitre = chapitres.find((c) => c.id === selectedChapitreId) ?? null

  const openErreurs = async () => {
    if (!session) return
    const ids = await fetchErrorQuestionIds(session.user.id)
    const questions = [...ids].map((id) => questionById(id)).filter((q): q is RevisionQuestion => !!q)
    setErreurQuestions(questions)
    setMode('erreurs')
  }

  useEffect(() => {
    if (!navState?.openErrors || !session) return
    let cancelled = false
    void fetchErrorQuestionIds(session.user.id).then((ids) => {
      if (cancelled) return
      const questions = [...ids].map((id) => questionById(id)).filter((q): q is RevisionQuestion => !!q)
      setErreurQuestions(questions)
      setMode('erreurs')
    })
    return () => {
      cancelled = true
    }
  }, [navState?.openErrors, session])

  if (mode === 'erreurs') {
    if (!erreurQuestions || erreurQuestions.length === 0) {
      return (
        <div>
          <div className="hero">
            <div className="hero-inner">
              <h1 className="hero-title text-2xl md:text-3xl">{t('revision.errors.title')}</h1>
            </div>
          </div>
          <div className="px-4 py-10 md:px-8">
            <div className="panel">
              <div className="panel-inner max-w-2xl">
                <p className="mb-4 text-jci-blue-700">{t('revision.errors.empty')}</p>
                <button type="button" onClick={() => setMode('list')} className="btn-secondary">
                  {t('revision.back')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )
    }
    return <QuestionRunner questions={erreurQuestions} onFinish={() => setMode('list')} />
  }

  if ((mode === 'qcm' || mode === 'texte_libre') && selectedChapitre) {
    const questions = questionsForChapitre(selectedChapitre.id).filter((q) => q.type === mode)
    return <QuestionRunner questions={questions} onFinish={() => setMode('list')} />
  }

  return (
    <div>
      <div className="hero">
        <div className="hero-inner">
          <h1 className="hero-title text-2xl md:text-3xl">{t('revision.title')}</h1>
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
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => switchReglement('olm')}
                  className={reglement === 'olm' ? 'btn-primary !px-3 !py-1.5' : 'btn-secondary !px-3 !py-1.5'}
                >
                  {t('revision.tab.olm')}
                </button>
                <button
                  type="button"
                  onClick={() => switchReglement('onm')}
                  className={reglement === 'onm' ? 'btn-primary !px-3 !py-1.5' : 'btn-secondary !px-3 !py-1.5'}
                >
                  {t('revision.tab.onm')}
                </button>
              </div>
              <button type="button" onClick={openErreurs} className="btn-ghost !px-2">
                {t('revision.errors.button')}
              </button>
            </div>

            {reglement === 'onm' && !isPresident && (
              <button type="button" onClick={() => setShowAllOnm((v) => !v)} className="btn-ghost mb-4 !px-0">
                {showAllOnm ? t('revision.essentiel.showEssentialOnly') : t('revision.essentiel.showAll')}
              </button>
            )}

            {!selectedChapitreId ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {visibleChapitres.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedChapitreId(c.id)}
                    className="card text-left hover:border-jci-blue-300"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-navy">{c.titre[lang]}</span>
                      {c.essentiel && reglement === 'onm' && <span className="badge-info">{t('revision.essentiel.badge')}</span>}
                    </div>
                    <p className="mt-1 text-xs text-jci-blue-500">{c.reference[lang]}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mx-auto max-w-xl">
                <button type="button" onClick={() => setSelectedChapitreId(null)} className="btn-ghost mb-4 !px-0">
                  {t('revision.back')}
                </button>
                <div className="card">
                  <h2 className="mb-2 text-lg font-bold text-navy">{selectedChapitre?.titre[lang]}</h2>
                  <p className="mb-4 text-xs text-jci-blue-500">{selectedChapitre?.reference[lang]}</p>

                  {selectedChapitre?.noteInfo && (
                    <p className="mb-4 rounded bg-amber-50 p-3 text-sm text-amber-800">{selectedChapitre.noteInfo[lang]}</p>
                  )}

                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => setMode('qcm')} className="btn-primary btn-arrow">
                      {t('revision.chapter.qcmButton')}
                    </button>
                    <button type="button" onClick={() => setMode('texte_libre')} className="btn-secondary">
                      {t('revision.chapter.texteLibreButton')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
