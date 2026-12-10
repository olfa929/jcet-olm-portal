import orientationQuestionsData from '../content/orientation-questions.json'
import type { OrientationQuestion, PosteCible } from '../types/content'

export const orientationQuestions = orientationQuestionsData as OrientationQuestion[]

export const POSTES_CIBLES: PosteCible[] = ['tresorier', 'vpfd', 'vppre', 'cj']

export const FIRST_CHOICE_POINTS = 3
export const SECOND_CHOICE_POINTS = 1

/** Score maximum atteignable par un seul poste : il faudrait être le 1er choix sur chaque question. */
export const MAX_SCORE_PER_POSTE = orientationQuestions.length * FIRST_CHOICE_POINTS

export interface OrientationAnswer {
  questionId: string
  firstChoice: PosteCible
  secondChoice: PosteCible
}

export interface PosteRanking {
  posteId: PosteCible
  score: number
  pct: number
  rank: number
  exAequo: boolean
}

/**
 * Vérifie que la banque de questions est bien formée : chaque question propose
 * exactement une option par poste cible, les 4 postes étant tous représentés.
 * Condition nécessaire pour que le score reste comparable entre postes et
 * pour que le test d'équilibre ait un sens.
 */
export function validateQuestionBank(questions: OrientationQuestion[] = orientationQuestions): void {
  questions.forEach((q) => {
    const postesInQuestion = q.options.map((o) => o.posteId)
    const uniquePostes = new Set(postesInQuestion)

    if (postesInQuestion.length !== POSTES_CIBLES.length) {
      throw new Error(`Question ${q.id} : ${postesInQuestion.length} options au lieu de ${POSTES_CIBLES.length}.`)
    }
    if (uniquePostes.size !== POSTES_CIBLES.length) {
      throw new Error(`Question ${q.id} : les options doivent couvrir les 4 postes sans répétition.`)
    }
    for (const posteId of POSTES_CIBLES) {
      if (!uniquePostes.has(posteId)) {
        throw new Error(`Question ${q.id} : le poste "${posteId}" n'est représenté par aucune option.`)
      }
    }
  })
}

function assertValidAnswer(answer: OrientationAnswer, question: OrientationQuestion | undefined): void {
  if (!question) {
    throw new Error(`Réponse à une question inconnue : ${answer.questionId}`)
  }
  if (answer.firstChoice === answer.secondChoice) {
    throw new Error(`Question ${answer.questionId} : le 1er et le 2e choix doivent être différents.`)
  }
  const availablePostes = new Set(question.options.map((o) => o.posteId))
  if (!availablePostes.has(answer.firstChoice) || !availablePostes.has(answer.secondChoice)) {
    throw new Error(`Question ${answer.questionId} : choix invalide, poste non proposé par cette question.`)
  }
}

/** Calcule le score brut par poste à partir des réponses (1er choix = +3, 2e choix = +1). */
export function computeScores(
  answers: OrientationAnswer[],
  questions: OrientationQuestion[] = orientationQuestions,
): Record<PosteCible, number> {
  const byId = new Map(questions.map((q) => [q.id, q]))
  const scores: Record<PosteCible, number> = { tresorier: 0, vpfd: 0, vppre: 0, cj: 0 }

  for (const answer of answers) {
    assertValidAnswer(answer, byId.get(answer.questionId))
    scores[answer.firstChoice] += FIRST_CHOICE_POINTS
    scores[answer.secondChoice] += SECOND_CHOICE_POINTS
  }

  return scores
}

/**
 * Classe les 4 postes par score décroissant, avec gestion des ex æquo :
 * deux postes à score égal partagent le même rang, et le rang suivant
 * reprend après le nombre de postes ex æquo (classement 1, 2, 2, 4).
 */
export function rankPostes(scores: Record<PosteCible, number>): PosteRanking[] {
  const sorted = POSTES_CIBLES.map((posteId) => ({
    posteId,
    score: scores[posteId],
    pct: Math.round((scores[posteId] / MAX_SCORE_PER_POSTE) * 100),
  })).sort((a, b) => b.score - a.score)

  const result: PosteRanking[] = []
  let rank = 1
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i].score !== sorted[i - 1].score) {
      rank = i + 1
    }
    const exAequo = sorted.filter((s) => s.score === sorted[i].score).length > 1
    result.push({ ...sorted[i], rank, exAequo })
  }
  return result
}

/** Mélange aléatoirement un tableau (Fisher-Yates) sans muter l'original — utilisé pour l'ordre d'affichage des options. */
export function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
