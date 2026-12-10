import { describe, expect, it } from 'vitest'
import { applyResult, initialProgress, isInErrorQueue, MASTERY_THRESHOLD } from './revisionProgress'

describe('applyResult', () => {
  it('une question neuve répondue juste une fois reste "learning" (pas encore maîtrisée)', () => {
    const p = applyResult(initialProgress(), true)
    expect(p.status).toBe('learning')
    expect(p.consecutiveCorrect).toBe(1)
  })

  it('deux réussites consécutives rendent la question "mastered"', () => {
    let p = initialProgress()
    p = applyResult(p, true)
    p = applyResult(p, true)
    expect(p.status).toBe('mastered')
    expect(p.consecutiveCorrect).toBe(MASTERY_THRESHOLD)
  })

  it('une erreur remet la série à 0, même après des réussites', () => {
    let p = initialProgress()
    p = applyResult(p, true)
    p = applyResult(p, false)
    expect(p.status).toBe('learning')
    expect(p.consecutiveCorrect).toBe(0)
  })

  it('une erreur après "mastered" fait ressortir la question de la file (repasse en learning)', () => {
    let p = initialProgress()
    p = applyResult(p, true)
    p = applyResult(p, true)
    expect(p.status).toBe('mastered')
    p = applyResult(p, false)
    expect(isInErrorQueue(p)).toBe(true)
  })
})

describe('isInErrorQueue', () => {
  it('une question neuve, jamais tentée, n\'est pas dans la file d\'erreurs', () => {
    expect(isInErrorQueue(initialProgress())).toBe(false)
  })
})
