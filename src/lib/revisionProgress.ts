export type ProgressStatus = 'new' | 'learning' | 'mastered'

export interface QuestionProgress {
  consecutiveCorrect: number
  status: ProgressStatus
}

export const MASTERY_THRESHOLD = 2

export function initialProgress(): QuestionProgress {
  return { consecutiveCorrect: 0, status: 'new' }
}

/**
 * Met à jour la progression d'une question après une réponse.
 * - correct : incrémente la série ; 2 réussites consécutives → "mastered" (sort de la file d'erreurs).
 * - incorrect : remet la série à 0 → "learning" (revient dans la file d'erreurs).
 */
export function applyResult(current: QuestionProgress, isCorrect: boolean): QuestionProgress {
  if (!isCorrect) {
    return { consecutiveCorrect: 0, status: 'learning' }
  }
  const consecutiveCorrect = current.consecutiveCorrect + 1
  return {
    consecutiveCorrect,
    status: consecutiveCorrect >= MASTERY_THRESHOLD ? 'mastered' : 'learning',
  }
}

/** Une question fait partie de "mes erreurs" tant qu'elle n'est pas maîtrisée et a déjà été tentée. */
export function isInErrorQueue(progress: QuestionProgress): boolean {
  return progress.status === 'learning'
}
