import { supabase } from './supabase'
import { applyResult, initialProgress, isInErrorQueue, type QuestionProgress } from './revisionProgress'

interface ProgressRow {
  question_id: string
  status: 'new' | 'learning' | 'mastered'
  consecutive_correct: number
}

export async function fetchProgressMap(userId: string): Promise<Map<string, QuestionProgress>> {
  const { data } = await supabase
    .from('revision_progress')
    .select('question_id, status, consecutive_correct')
    .eq('user_id', userId)

  const map = new Map<string, QuestionProgress>()
  for (const row of (data as ProgressRow[]) ?? []) {
    map.set(row.question_id, { status: row.status, consecutiveCorrect: row.consecutive_correct })
  }
  return map
}

export async function fetchErrorQuestionIds(userId: string): Promise<Set<string>> {
  const map = await fetchProgressMap(userId)
  const ids = new Set<string>()
  for (const [questionId, progress] of map) {
    if (isInErrorQueue(progress)) ids.add(questionId)
  }
  return ids
}

export async function recordAttempt(
  userId: string,
  questionId: string,
  mode: 'qcm' | 'texte_libre',
  isCorrect: boolean,
  details: Record<string, unknown>,
  previous: QuestionProgress | undefined,
): Promise<QuestionProgress> {
  const next = applyResult(previous ?? initialProgress(), isCorrect)

  await supabase.from('revision_attempts_log').insert({
    user_id: userId,
    question_id: questionId,
    mode,
    is_correct: isCorrect,
    details,
  })

  await supabase.from('revision_progress').upsert(
    {
      user_id: userId,
      question_id: questionId,
      status: next.status,
      consecutive_correct: next.consecutiveCorrect,
      last_attempt_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,question_id' },
  )

  return next
}
