import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { getStoredLang } from '../../lib/i18n'
import { shuffle } from '../../lib/orientationScoring'
import { matchKeywords, type KeywordMatchResult } from '../../lib/textMatching'
import { fetchProgressMap, recordAttempt } from '../../lib/revisionProgressStore'
import type { QuestionProgress } from '../../lib/revisionProgress'
import type { RevisionQuestion } from '../../types/revision'
import { CheckCircleIcon, XCircleIcon } from '../icons'

export function QuestionRunner({ questions, onFinish }: { questions: RevisionQuestion[]; onFinish: () => void }) {
  const { t } = useTranslation()
  const { session } = useAuth()
  const lang = getStoredLang()

  const [progressMap, setProgressMap] = useState<Map<string, QuestionProgress>>(new Map())
  const [currentIndex, setCurrentIndex] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)

  // État QCM
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const [qcmAnswered, setQcmAnswered] = useState(false)

  // État texte libre
  const [responseText, setResponseText] = useState('')
  const [matchResult, setMatchResult] = useState<KeywordMatchResult | null>(null)
  const [selfAssessment, setSelfAssessment] = useState<'bon' | 'a_revoir' | null>(null)

  useEffect(() => {
    if (session) void fetchProgressMap(session.user.id).then(setProgressMap)
  }, [session])

  // Une fois la dernière question répondue, currentIndex dépasse la liste
  // (voir goNext) : question est alors undefined jusqu'à ce que le rendu du
  // résumé prenne le relais plus bas. Le hook doit rester inconditionnel.
  const question = questions[currentIndex] as RevisionQuestion | undefined
  const shuffledOptions = useMemo(
    () => (question?.type === 'qcm' ? shuffle(question.options) : []),
    [question],
  )

  const resetQuestionState = () => {
    setSelectedOptionId(null)
    setQcmAnswered(false)
    setResponseText('')
    setMatchResult(null)
    setSelfAssessment(null)
  }

  const goNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1)
      resetQuestionState()
    } else {
      setCurrentIndex(currentIndex + 1) // dépasse la liste -> affiche le résumé
    }
  }

  const handleQcmSelect = async (optionId: string) => {
    if (!question || qcmAnswered || question.type !== 'qcm') return
    setSelectedOptionId(optionId)
    setQcmAnswered(true)
    const isCorrect = optionId === question.bonneReponseId
    if (isCorrect) setCorrectCount((c) => c + 1)
    if (session) {
      const next = await recordAttempt(
        session.user.id,
        question.id,
        'qcm',
        isCorrect,
        { chosenOptionId: optionId },
        progressMap.get(question.id),
      )
      setProgressMap((m) => new Map(m).set(question.id, next))
    }
  }

  const handleVerifyTexteLibre = () => {
    if (!question || question.type !== 'texte_libre') return
    setMatchResult(matchKeywords(responseText, question.pointsCles, lang))
  }

  const handleSelfAssessment = async (assessment: 'bon' | 'a_revoir') => {
    if (!question || question.type !== 'texte_libre') return
    setSelfAssessment(assessment)
    const isCorrect = assessment === 'bon'
    if (isCorrect) setCorrectCount((c) => c + 1)
    if (session) {
      const next = await recordAttempt(
        session.user.id,
        question.id,
        'texte_libre',
        isCorrect,
        {
          reponse: responseText,
          pointsTrouves: matchResult?.found.length ?? 0,
          pointsManquants: matchResult?.missing.length ?? 0,
          autoEvaluation: assessment,
        },
        progressMap.get(question.id),
      )
      setProgressMap((m) => new Map(m).set(question.id, next))
    }
  }

  if (!question) {
    return (
      <div>
        <div className="hero">
          <div className="hero-inner text-center">
            <h1 className="hero-title text-2xl md:text-3xl">{t('revision.summary.title')}</h1>
          </div>
        </div>
        <div className="px-4 py-10 text-center">
          <div className="panel">
            <div className="panel-inner max-w-md">
              <p className="mb-6 text-lg text-jci-blue-800">
                {t('revision.summary.score', { correct: correctCount, total: questions.length })}
              </p>
              <button type="button" onClick={onFinish} className="btn-primary btn-arrow">
                {t('revision.finish')}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="hero">
        <div className="hero-inner">
          <h1 className="hero-title text-xl md:text-2xl">
            {t('revision.question', { current: currentIndex + 1, total: questions.length })}
          </h1>
        </div>
      </div>

      <div className="px-4 py-10 md:px-8">
        <div className="panel">
          <div className="panel-inner max-w-2xl">
            <div className="card">
              <h2 className="mb-5 text-lg font-bold text-navy">{question.question[lang]}</h2>

              {question.type === 'qcm' && (
                <div className="flex flex-col gap-2.5">
                  {shuffledOptions.map((opt) => {
                    const isSelected = selectedOptionId === opt.id
                    const isCorrectOption = opt.id === question.bonneReponseId
                    let style = 'border-jci-blue-200 text-jci-blue-800'
                    if (qcmAnswered && isCorrectOption) style = 'border-green-600 bg-green-50 text-green-900'
                    else if (qcmAnswered && isSelected) style = 'border-red-500 bg-red-50 text-red-900'

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={qcmAnswered}
                        onClick={() => handleQcmSelect(opt.id)}
                        className={`flex items-center gap-3 rounded-[5px] border px-4 py-4 text-left text-sm disabled:cursor-default ${style}`}
                      >
                        {qcmAnswered && isCorrectOption && <CheckCircleIcon className="h-5 w-5 shrink-0 text-green-700" />}
                        {qcmAnswered && !isCorrectOption && isSelected && (
                          <XCircleIcon className="h-5 w-5 shrink-0 text-red-600" />
                        )}
                        <span>{opt.texte[lang]}</span>
                      </button>
                    )
                  })}

                  {qcmAnswered && (
                    <div className="mt-2 flex items-start gap-2 rounded-[5px] bg-jci-blue-50 p-4 text-sm">
                      {selectedOptionId === question.bonneReponseId ? (
                        <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-green-700" />
                      ) : (
                        <XCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                      )}
                      <div>
                        <p className="mb-1 font-semibold text-navy">
                          {selectedOptionId === question.bonneReponseId
                            ? t('revision.qcm.correct')
                            : t('revision.qcm.incorrect')}
                        </p>
                        <p className="mb-1 text-jci-blue-800">{question.explication[lang]}</p>
                        <p className="text-xs text-jci-blue-500">{question.reference[lang]}</p>
                      </div>
                    </div>
                  )}

                  {qcmAnswered && (
                    <button type="button" onClick={goNext} className="btn-primary btn-arrow mt-2 self-end">
                      {t('revision.qcm.next')}
                    </button>
                  )}
                </div>
              )}

              {question.type === 'texte_libre' && (
                <div className="flex flex-col gap-3">
                  <textarea
                    value={responseText}
                    onChange={(e) => setResponseText(e.target.value)}
                    disabled={!!matchResult}
                    placeholder={t('revision.texteLibre.placeholder')}
                    className="field-input min-h-[120px] disabled:bg-jci-blue-50"
                  />

                  {!matchResult && (
                    <button
                      type="button"
                      onClick={handleVerifyTexteLibre}
                      disabled={responseText.trim().length === 0}
                      className="btn-primary self-end"
                    >
                      {t('revision.texteLibre.verify')}
                    </button>
                  )}

                  {matchResult && (
                    <div className="rounded-[5px] bg-jci-blue-50 p-4 text-sm">
                      {matchResult.found.length > 0 && (
                        <div className="mb-3 flex items-start gap-2">
                          <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-green-700" />
                          <div>
                            <p className="font-semibold text-green-800">{t('revision.texteLibre.pointsFound')}</p>
                            <ul className="list-inside list-disc text-jci-blue-800">
                              {matchResult.found.map((p, i) => (
                                <li key={i}>{p[lang][0]}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                      {matchResult.missing.length > 0 && (
                        <div className="mb-3 flex items-start gap-2">
                          <XCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                          <div>
                            <p className="font-semibold text-amber-800">{t('revision.texteLibre.pointsMissing')}</p>
                            <ul className="list-inside list-disc text-jci-blue-800">
                              {matchResult.missing.map((p, i) => (
                                <li key={i}>{p[lang][0]}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                      <p className="mb-1 font-semibold text-navy">{t('revision.texteLibre.modelAnswer')}</p>
                      <p className="mb-2 text-jci-blue-800">{question.reponseModele[lang]}</p>
                      <p className="mb-3 text-xs italic text-jci-blue-500">{t('revision.texteLibre.disclaimer')}</p>

                      {!selfAssessment ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelfAssessment('bon')}
                            className="btn bg-green-600 text-white hover:bg-green-700"
                          >
                            <CheckCircleIcon className="h-4 w-4" />
                            {t('revision.texteLibre.markGood')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelfAssessment('a_revoir')}
                            className="btn bg-amber-500 text-white hover:bg-amber-600"
                          >
                            <XCircleIcon className="h-4 w-4" />
                            {t('revision.texteLibre.markReview')}
                          </button>
                        </div>
                      ) : (
                        <button type="button" onClick={goNext} className="btn-primary btn-arrow">
                          {t('revision.qcm.next')}
                        </button>
                      )}

                      <p className="mt-2 text-xs text-jci-blue-400">{question.reference[lang]}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
