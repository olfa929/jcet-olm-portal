import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { getStoredLang } from '../lib/i18n'
import { chapitresFor, questionById, questionsForChapitre } from '../lib/revisionContent'
import { fetchErrorQuestionIds } from '../lib/revisionProgressStore'
import { QuestionRunner } from '../components/revision/QuestionRunner'
import type { Reglement, RevisionQuestion } from '../types/revision'

type Mode = 'list' | 'qcm' | 'texte_libre' | 'erreurs'

export function Revision() {
  const { t } = useTranslation()
  const { profile, session } = useAuth()
  const lang = getStoredLang()
  const isPresident = profile?.role === 'president'

  const [reglement, setReglement] = useState<Reglement>('olm')
  const [selectedChapitreId, setSelectedChapitreId] = useState<string | null>(null)
  const [showAllOnm, setShowAllOnm] = useState(false)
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

  if (mode === 'erreurs') {
    if (!erreurQuestions || erreurQuestions.length === 0) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-10">
          <h1 className="mb-4 text-xl font-semibold text-jci-blue-900">{t('revision.errors.title')}</h1>
          <p className="text-jci-blue-700">{t('revision.errors.empty')}</p>
          <button
            type="button"
            onClick={() => setMode('list')}
            className="mt-4 rounded border border-jci-blue-200 px-4 py-2 text-sm text-jci-blue-700"
          >
            {t('revision.back')}
          </button>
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
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-4 text-2xl font-semibold text-jci-blue-900">{t('revision.title')}</h1>

      <div className="mb-6 flex items-center justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => switchReglement('olm')}
            className={`rounded px-3 py-1.5 text-sm ${reglement === 'olm' ? 'bg-jci-blue-700 text-white' : 'border border-jci-blue-200 text-jci-blue-700'}`}
          >
            {t('revision.tab.olm')}
          </button>
          <button
            type="button"
            onClick={() => switchReglement('onm')}
            className={`rounded px-3 py-1.5 text-sm ${reglement === 'onm' ? 'bg-jci-blue-700 text-white' : 'border border-jci-blue-200 text-jci-blue-700'}`}
          >
            {t('revision.tab.onm')}
          </button>
        </div>
        <button type="button" onClick={openErreurs} className="text-sm text-jci-blue-600 underline">
          {t('revision.errors.button')}
        </button>
      </div>

      {reglement === 'onm' && !isPresident && (
        <button
          type="button"
          onClick={() => setShowAllOnm((v) => !v)}
          className="mb-4 text-sm text-jci-blue-600 underline"
        >
          {showAllOnm ? t('revision.essentiel.showEssentialOnly') : t('revision.essentiel.showAll')}
        </button>
      )}

      {!selectedChapitreId ? (
        <div className="flex flex-col gap-3">
          {visibleChapitres.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedChapitreId(c.id)}
              className="rounded-lg border border-jci-blue-100 p-4 text-left hover:border-jci-blue-300"
            >
              <div className="flex items-center gap-2">
                <span className="font-medium text-jci-blue-900">{c.titre[lang]}</span>
                {c.essentiel && reglement === 'onm' && (
                  <span className="rounded bg-jci-blue-50 px-2 py-0.5 text-xs font-medium text-jci-blue-700">
                    {t('revision.essentiel.badge')}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-jci-blue-500">{c.reference[lang]}</p>
            </button>
          ))}
        </div>
      ) : (
        <div>
          <button
            type="button"
            onClick={() => setSelectedChapitreId(null)}
            className="mb-4 text-sm text-jci-blue-600 underline"
          >
            {t('revision.back')}
          </button>
          <h2 className="mb-2 text-lg font-semibold text-jci-blue-900">{selectedChapitre?.titre[lang]}</h2>
          <p className="mb-4 text-xs text-jci-blue-500">{selectedChapitre?.reference[lang]}</p>

          {selectedChapitre?.noteInfo && (
            <p className="mb-4 rounded bg-amber-50 p-3 text-sm text-amber-800">{selectedChapitre.noteInfo[lang]}</p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setMode('qcm')}
              className="rounded bg-jci-blue-700 px-4 py-2 text-sm font-medium text-white"
            >
              {t('revision.chapter.qcmButton')}
            </button>
            <button
              type="button"
              onClick={() => setMode('texte_libre')}
              className="rounded border border-jci-blue-200 px-4 py-2 text-sm text-jci-blue-700"
            >
              {t('revision.chapter.texteLibreButton')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
