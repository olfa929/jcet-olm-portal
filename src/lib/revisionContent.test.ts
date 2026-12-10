import { describe, expect, it } from 'vitest'
import { revisionChapitres, revisionQuestions, questionsForChapitre } from './revisionContent'

describe('intégrité du contenu de révision', () => {
  it('chaque question référence un chapitre qui existe', () => {
    const chapitreIds = new Set(revisionChapitres.map((c) => c.id))
    for (const q of revisionQuestions) {
      expect(chapitreIds.has(q.chapitreId)).toBe(true)
    }
  })

  it('chaque QCM a une bonne réponse qui correspond à une option existante', () => {
    for (const q of revisionQuestions) {
      if (q.type !== 'qcm') continue
      const optionIds = q.options.map((o) => o.id)
      expect(optionIds).toContain(q.bonneReponseId)
    }
  })

  it('chaque QCM a au moins 2 options, chacune avec un texte fr et ar', () => {
    for (const q of revisionQuestions) {
      if (q.type !== 'qcm') continue
      expect(q.options.length).toBeGreaterThanOrEqual(2)
      for (const o of q.options) {
        expect(o.texte.fr.length).toBeGreaterThan(0)
        expect(o.texte.ar.length).toBeGreaterThan(0)
      }
    }
  })

  it('chaque question texte libre a au moins un point-clé avec formulations fr et ar', () => {
    for (const q of revisionQuestions) {
      if (q.type !== 'texte_libre') continue
      expect(q.pointsCles.length).toBeGreaterThan(0)
      for (const p of q.pointsCles) {
        expect(p.fr.length).toBeGreaterThan(0)
        expect(p.ar.length).toBeGreaterThan(0)
      }
    }
  })

  it('chaque question et chaque chapitre cite une référence (article + page)', () => {
    for (const c of revisionChapitres) {
      expect(c.reference.fr.length).toBeGreaterThan(0)
    }
    for (const q of revisionQuestions) {
      expect(q.reference.fr.length).toBeGreaterThan(0)
    }
  })

  it('les chapitres OLM couvrent bien les 11 articles (1-2 fusionnés), avec au moins 8 QCM et 3 questions à taper', () => {
    // Articles 9 et 11 du RI OLM sont des paragraphes très courts dans le texte source :
    // ils sont volontairement en-dessous du minimum plutôt que de contenir des questions inventées.
    const chapitresADensiteReduite = new Set(['olm-annulation', 'olm-divers'])
    const olmChapitres = revisionChapitres.filter((c) => c.reglement === 'olm')
    expect(olmChapitres).toHaveLength(10) // 11 articles, 1+2 fusionnés

    for (const chapitre of olmChapitres) {
      const questions = questionsForChapitre(chapitre.id)
      const qcm = questions.filter((q) => q.type === 'qcm')
      const texteLibre = questions.filter((q) => q.type === 'texte_libre')
      if (chapitresADensiteReduite.has(chapitre.id)) {
        expect(qcm.length).toBeGreaterThan(0)
        expect(texteLibre.length).toBeGreaterThan(0)
      } else {
        expect(qcm.length).toBeGreaterThanOrEqual(8)
        expect(texteLibre.length).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('les 11 articles du RI ONM sont tous couverts par au moins une question', () => {
    const onmChapitres = revisionChapitres.filter((c) => c.reglement === 'onm')
    expect(onmChapitres).toHaveLength(11)
    for (const chapitre of onmChapitres) {
      expect(questionsForChapitre(chapitre.id).length).toBeGreaterThan(0)
    }
  })

  it('le parcours Essentiel de l\'ONM inclut au moins les articles 1, 2, 8, 9 et 11', () => {
    const essentielIds = new Set(
      revisionChapitres.filter((c) => c.reglement === 'onm' && c.essentiel).map((c) => c.id),
    )
    for (const id of ['onm-olm-admission', 'onm-cotisation-finances', 'onm-reunions-nationales', 'onm-modalites-vote', 'onm-zones']) {
      expect(essentielIds.has(id)).toBe(true)
    }
  })

  it("n'a pas de question à réponse unique sur le point connu comme incohérent (VPE de zone), mais une note d'information", () => {
    const hasInconsistencyQuestion = revisionQuestions.some(
      (q) => q.question.fr.includes('4.5.2') || q.question.fr.includes('11.3.1.2'),
    )
    expect(hasInconsistencyQuestion).toBe(false)

    const zones = revisionChapitres.find((c) => c.id === 'onm-zones')
    expect(zones?.noteInfo?.fr).toMatch(/4\.5\.2/)
    expect(zones?.noteInfo?.fr).toMatch(/11\.3\.1\.2/)
  })
})
