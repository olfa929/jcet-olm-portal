import { describe, expect, it } from 'vitest'
import {
  MAX_SCORE_PER_POSTE,
  POSTES_CIBLES,
  computeScores,
  orientationQuestions,
  rankPostes,
  validateQuestionBank,
  type OrientationAnswer,
} from './orientationScoring'
import type { PosteCible } from '../types/content'

describe('banque de questions', () => {
  it('contient entre 15 et 20 questions', () => {
    expect(orientationQuestions.length).toBeGreaterThanOrEqual(15)
    expect(orientationQuestions.length).toBeLessThanOrEqual(20)
  })

  it('propose exactement une option par poste, pour chaque question', () => {
    expect(() => validateQuestionBank()).not.toThrow()
  })
})

/** Un répondant qui choisit systématiquement `poste` en 1er choix (et un autre poste fixe en 2e). */
function alwaysFirstStrategy(poste: PosteCible): OrientationAnswer[] {
  return orientationQuestions.map((q) => {
    const second = q.options.find((o) => o.posteId !== poste)!.posteId
    return { questionId: q.id, firstChoice: poste, secondChoice: second }
  })
}

describe("équilibre du test d'orientation", () => {
  it.each(POSTES_CIBLES)('le poste "%s" peut arriver seul en tête du classement', (poste) => {
    const answers = alwaysFirstStrategy(poste)
    const scores = computeScores(answers)
    const ranking = rankPostes(scores)

    expect(scores[poste]).toBe(MAX_SCORE_PER_POSTE)

    const top = ranking.find((r) => r.rank === 1)!
    expect(top.posteId).toBe(poste)
    expect(top.exAequo).toBe(false)
  })

  it('les 4 postes sont représentés au moins une fois en 1ère position sur l\'ensemble des questions', () => {
    for (const poste of POSTES_CIBLES) {
      const hasFirstOption = orientationQuestions.some((q) => q.options.some((o) => o.posteId === poste))
      expect(hasFirstOption).toBe(true)
    }
  })
})

describe('computeScores', () => {
  it('attribue +3 au 1er choix et +1 au 2e choix', () => {
    const q = orientationQuestions[0]
    const [first, second] = q.options.map((o) => o.posteId)
    const scores = computeScores([{ questionId: q.id, firstChoice: first, secondChoice: second }])
    expect(scores[first]).toBe(3)
    expect(scores[second]).toBe(1)
  })

  it('rejette un 1er et un 2e choix identiques', () => {
    const q = orientationQuestions[0]
    const poste = q.options[0].posteId
    expect(() => computeScores([{ questionId: q.id, firstChoice: poste, secondChoice: poste }])).toThrow()
  })

  it('rejette un choix pour un poste absent de la question', () => {
    const q = orientationQuestions[0]
    const [valid] = q.options.map((o) => o.posteId)
    expect(() =>
      computeScores([{ questionId: q.id, firstChoice: valid, secondChoice: 'poste-inexistant' as PosteCible }]),
    ).toThrow()
  })
})

describe('rankPostes', () => {
  it('détecte les ex æquo et saute le rang suivant en conséquence', () => {
    const ranking = rankPostes({ tresorier: 10, vpfd: 10, vppre: 5, cj: 0 })
    const byPoste = Object.fromEntries(ranking.map((r) => [r.posteId, r]))

    expect(byPoste.tresorier.rank).toBe(1)
    expect(byPoste.vpfd.rank).toBe(1)
    expect(byPoste.tresorier.exAequo).toBe(true)
    expect(byPoste.vpfd.exAequo).toBe(true)
    expect(byPoste.vppre.rank).toBe(3)
    expect(byPoste.vppre.exAequo).toBe(false)
    expect(byPoste.cj.rank).toBe(4)
  })
})
