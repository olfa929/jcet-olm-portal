import { supabase } from './supabase'
import { revisionQuestions, questionById, revisionChapitres } from './revisionContent'
import { isInErrorQueue, type QuestionProgress } from './revisionProgress'
import type { Reglement } from '../types/revision'
import type { Lang, OrientationAttemptRow } from '../types/db'
import type { PosteRanking } from './orientationScoring'

interface ProgressRow {
  question_id: string
  status: 'new' | 'learning' | 'mastered'
  consecutive_correct: number
  last_attempt_at: string
}

export interface LastChapitre {
  id: string
  titre: string
  reglement: Reglement
}

export interface RevisionSummary {
  doneOlm: number
  totalOlm: number
  doneOnm: number
  totalOnm: number
  errorCount: number
  lastChapitre: LastChapitre | null
}

const TOTAL_QUESTIONS_PAR_REGLEMENT: Record<Reglement, number> = {
  olm: revisionQuestions.filter((q) => q.reglement === 'olm').length,
  onm: revisionQuestions.filter((q) => q.reglement === 'onm').length,
}

export async function fetchRevisionSummary(userId: string, lang: Lang): Promise<RevisionSummary> {
  const { data } = await supabase
    .from('revision_progress')
    .select('question_id, status, consecutive_correct, last_attempt_at')
    .eq('user_id', userId)
    .order('last_attempt_at', { ascending: false })

  const rows = (data as ProgressRow[]) ?? []

  let doneOlm = 0
  let doneOnm = 0
  let errorCount = 0
  let lastChapitre: LastChapitre | null = null

  for (const row of rows) {
    const q = questionById(row.question_id)
    if (!q) continue
    if (q.reglement === 'olm') doneOlm++
    else doneOnm++

    const progress: QuestionProgress = { status: row.status, consecutiveCorrect: row.consecutive_correct }
    if (isInErrorQueue(progress)) errorCount++

    if (!lastChapitre) {
      const chapitre = revisionChapitres.find((c) => c.id === q.chapitreId)
      if (chapitre) {
        lastChapitre = { id: chapitre.id, titre: chapitre.titre[lang], reglement: chapitre.reglement }
      }
    }
  }

  return {
    doneOlm,
    totalOlm: TOTAL_QUESTIONS_PAR_REGLEMENT.olm,
    doneOnm,
    totalOnm: TOTAL_QUESTIONS_PAR_REGLEMENT.onm,
    errorCount,
    lastChapitre,
  }
}

export async function fetchLatestOrientationRanking(userId: string): Promise<PosteRanking[] | null> {
  const { data } = await supabase
    .from('orientation_attempts')
    .select('ranking')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return (data as OrientationAttemptRow | null)?.ranking ?? null
}

export interface PresidentSummary {
  activeMembers: number
  totalMembers: number
  weakChaptersCount: number
}

export async function fetchPresidentSummary(): Promise<PresidentSummary> {
  const [{ data: membres }, { data: attempts }] = await Promise.all([
    supabase.from('profiles').select('id').eq('role', 'membre'),
    supabase.from('revision_attempts_log').select('user_id, question_id, is_correct'),
  ])

  const totalMembers = (membres as { id: string }[] | null)?.length ?? 0
  const attemptRows = (attempts as { user_id: string; question_id: string; is_correct: boolean }[]) ?? []
  const activeMemberIds = new Set(attemptRows.map((a) => a.user_id))

  const parMembreEtChapitre = new Map<string, { correct: number; total: number }>()
  for (const a of attemptRows) {
    const q = questionById(a.question_id)
    if (!q) continue
    const key = `${a.user_id}:${q.chapitreId}`
    const current = parMembreEtChapitre.get(key) ?? { correct: 0, total: 0 }
    current.total++
    if (a.is_correct) current.correct++
    parMembreEtChapitre.set(key, current)
  }

  let weakChaptersCount = 0
  for (const { correct, total } of parMembreEtChapitre.values()) {
    if (total >= 2 && Math.round((correct / total) * 100) < 60) weakChaptersCount++
  }

  return {
    activeMembers: activeMemberIds.size,
    totalMembers,
    weakChaptersCount,
  }
}
