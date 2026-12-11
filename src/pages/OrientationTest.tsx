import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { getStoredLang } from '../lib/i18n'
import {
  computeScores,
  orientationQuestions,
  rankPostes,
  shuffle,
  type OrientationAnswer,
  type PosteRanking,
} from '../lib/orientationScoring'
import type { PosteCible } from '../types/content'
import type { OrientationAttemptRow } from '../types/db'
import { OrientationResult } from '../components/OrientationResult'
import { CheckCircleIcon } from '../components/icons'

type Mode = 'intro' | 'testing' | 'result'

function Hero({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="hero">
      <div className="hero-inner">
        <h1 className="hero-title text-2xl md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-jci-blue-100">{subtitle}</p>}
        <div className="hero-dashes">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  )
}

export function OrientationTest() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const lang = getStoredLang()

  const [mode, setMode] = useState<Mode>('intro')
  const [history, setHistory] = useState<OrientationAttemptRow[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [draftAnswers, setDraftAnswers] = useState<Record<string, { first?: PosteCible; second?: PosteCible }>>({})
  const [ranking, setRanking] = useState<PosteRanking[] | null>(null)
  const [saveError, setSaveError] = useState(false)
  const [formError, setFormError] = useState(false)

  useEffect(() => {
    if (!session) return
    supabase
      .from('orientation_attempts')
      .select('*')
      .eq('user_id', session.user.id)
      .order('completed_at', { ascending: false })
      .then(({ data }) => setHistory((data as OrientationAttemptRow[]) ?? []))
  }, [session])

  const question = orientationQuestions[currentIndex]
  const shuffledOptions = useMemo(() => shuffle(question.options), [question.options])
  const draft = draftAnswers[question.id] ?? {}
  const isLast = currentIndex === orientationQuestions.length - 1

  const startTest = () => {
    setDraftAnswers({})
    setCurrentIndex(0)
    setRanking(null)
    setSaveError(false)
    setMode('testing')
  }

  const choose = (slot: 'first' | 'second', posteId: PosteCible) => {
    setFormError(false)
    setDraftAnswers((prev) => ({ ...prev, [question.id]: { ...prev[question.id], [slot]: posteId } }))
  }

  const goTo = (index: number) => {
    setFormError(false)
    setCurrentIndex(index)
  }

  const handleNext = async () => {
    if (!draft.first || !draft.second || draft.first === draft.second) {
      setFormError(true)
      return
    }

    if (!isLast) {
      goTo(currentIndex + 1)
      return
    }

    const answers: OrientationAnswer[] = orientationQuestions.map((q) => {
      const a = draftAnswers[q.id]!
      return { questionId: q.id, firstChoice: a.first!, secondChoice: a.second! }
    })

    const scores = computeScores(answers)
    const computedRanking = rankPostes(scores)
    setRanking(computedRanking)
    setMode('result')

    if (session) {
      const { error } = await supabase.from('orientation_attempts').insert({
        user_id: session.user.id,
        answers,
        scores,
        ranking: computedRanking,
      })
      setSaveError(!!error)
      if (!error) {
        supabase
          .from('orientation_attempts')
          .select('*')
          .eq('user_id', session.user.id)
          .order('completed_at', { ascending: false })
          .then(({ data }) => setHistory((data as OrientationAttemptRow[]) ?? []))
      }
    }
  }

  if (mode === 'intro') {
    return (
      <div>
        <Hero title={t('orientation.title')} subtitle={t('orientation.intro')} />
        <div className="px-4 py-10 md:px-8">
          <div className="panel">
            <div className="panel-inner max-w-2xl">
              <button type="button" onClick={startTest} className="btn-primary btn-arrow mb-10">
                {history.length > 0 ? t('orientation.retry') : t('orientation.start')}
              </button>

              <h2 className="mb-4 text-lg font-bold text-navy">{t('orientation.history.title')}</h2>
              {history.length === 0 ? (
                <p className="text-sm text-jci-blue-600">{t('orientation.history.empty')}</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {history.map((attempt) => (
                    <div key={attempt.id} className="card">
                      <p className="mb-2 text-xs text-jci-blue-500">
                        {t('orientation.history.passedOn', {
                          date: new Date(attempt.completed_at).toLocaleDateString(lang === 'ar' ? 'ar-TN' : 'fr-FR'),
                        })}
                      </p>
                      <OrientationResult ranking={attempt.ranking} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (mode === 'result' && ranking) {
    return (
      <div>
        <Hero title={t('orientation.result.title')} />
        <div className="px-4 py-10 md:px-8">
          <div className="panel">
            <div className="panel-inner max-w-2xl">
              <div className="card">
                {saveError && <p className="mb-4 text-sm text-red-600">{t('orientation.error.save')}</p>}
                <OrientationResult ranking={ranking} />
              </div>
              <button type="button" onClick={startTest} className="btn-primary btn-arrow mt-6">
                {t('orientation.retry')}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // mode === 'testing'
  return (
    <div>
      <Hero title={t('orientation.question', { current: currentIndex + 1, total: orientationQuestions.length })} />
      <div className="px-4 py-10 md:px-8">
        <div className="panel">
          <div className="panel-inner max-w-2xl">
            <div className="card">
              <h2 className="mb-6 text-lg font-bold text-navy">{question.texte[lang]}</h2>

              <fieldset className="mb-6">
                <legend className="mb-2 text-sm font-semibold text-jci-blue-800">{t('orientation.firstChoice')}</legend>
                <div className="flex flex-col gap-2">
                  {shuffledOptions.map((opt) => {
                    const isSelected = draft.first === opt.posteId
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => choose('first', opt.posteId)}
                        disabled={draft.second === opt.posteId}
                        className={`flex items-center gap-3 rounded-[5px] border px-4 py-3.5 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40 ${
                          isSelected
                            ? 'border-jci-blue-700 bg-jci-blue-50 font-medium text-jci-blue-900'
                            : 'border-jci-blue-200 text-jci-blue-800'
                        }`}
                      >
                        {isSelected && <CheckCircleIcon className="h-5 w-5 shrink-0 text-jci-blue-700" />}
                        <span>{opt.texte[lang]}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <fieldset className="mb-6">
                <legend className="mb-2 text-sm font-semibold text-jci-blue-800">{t('orientation.secondChoice')}</legend>
                <div className="flex flex-col gap-2">
                  {shuffledOptions.map((opt) => {
                    const isSelected = draft.second === opt.posteId
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => choose('second', opt.posteId)}
                        disabled={draft.first === opt.posteId}
                        className={`flex items-center gap-3 rounded-[5px] border px-4 py-3.5 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40 ${
                          isSelected
                            ? 'border-jci-blue-700 bg-jci-blue-50 font-medium text-jci-blue-900'
                            : 'border-jci-blue-200 text-jci-blue-800'
                        }`}
                      >
                        {isSelected && <CheckCircleIcon className="h-5 w-5 shrink-0 text-jci-blue-700" />}
                        <span>{opt.texte[lang]}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              {formError && <p className="mb-4 text-sm text-red-600">{t('orientation.error.incomplete')}</p>}

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => goTo(Math.max(0, currentIndex - 1))}
                  disabled={currentIndex === 0}
                  className="btn-secondary disabled:opacity-40"
                >
                  {t('orientation.prev')}
                </button>
                <button type="button" onClick={handleNext} className="btn-primary btn-arrow">
                  {isLast ? t('orientation.submit') : t('orientation.next')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
