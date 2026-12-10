import type { Lang } from '../types/db'
import type { PointCle } from '../types/revision'

/**
 * Normalise un texte pour la comparaison : minuscules, sans accents/ponctuation,
 * espaces réduits. En arabe, retire aussi les diacritiques (tashkeel) et unifie
 * les variantes de alif, ya et ta marbuta — les fautes les plus fréquentes.
 */
export function normalize(text: string, lang: Lang): string {
  let t = text.toLowerCase().trim()

  if (lang === 'ar') {
    t = t.replace(/[ً-ٰٟۖ-ۭ]/g, '') // tashkeel
    t = t.replace(/ـ/g, '') // tatweel
    t = t.replace(/[إأآا]/g, 'ا') // variantes de alif
    t = t.replace(/[ىي]/g, 'ي') // alif maksura / ya
    t = t.replace(/[ةه]/g, 'ه') // ta marbuta / ha
  } else {
    t = t.normalize('NFD').replace(/[̀-ͯ]/g, '') // accents
  }

  // Ponctuation (latine + arabe) → espace, puis espaces multiples réduits.
  t = t.replace(/[.,;:!?'"«»()[\]{}\-_/\\،؛؟]/g, ' ')
  t = t.replace(/\s+/g, ' ').trim()

  return t
}

function tokenize(text: string, lang: Lang): string[] {
  return normalize(text, lang).split(' ').filter(Boolean)
}

/** Distance de Levenshtein, pour tolérer les petites fautes de frappe. */
function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  const prev = new Array(n + 1)
  const curr = new Array(n + 1)
  for (let j = 0; j <= n; j++) prev[j] = j

  for (let i = 1; i <= m; i++) {
    curr[0] = i
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j]
  }
  return prev[n]
}

/** Tolérance proportionnelle à la longueur du mot : mots courts = exacts, mots longs = 1-2 fautes admises. */
function maxDistanceFor(word: string): number {
  if (word.length <= 3) return 0
  if (word.length <= 7) return 1
  return 2
}

function wordMatchesAny(word: string, responseWords: string[]): boolean {
  const maxDist = maxDistanceFor(word)
  return responseWords.some((w) => levenshtein(word, w) <= maxDist)
}

/** Une formulation (ex. "payer la cotisation") est trouvée si chacun de ses mots a un équivalent proche dans la réponse. */
function phraseMatches(phrase: string, lang: Lang, responseWords: string[]): boolean {
  const phraseWords = tokenize(phrase, lang)
  if (phraseWords.length === 0) return false
  return phraseWords.every((w) => wordMatchesAny(w, responseWords))
}

export interface KeywordMatchResult {
  found: PointCle[]
  missing: PointCle[]
}

/**
 * Compare une réponse libre aux points-clés attendus. Détection indicative
 * uniquement (pas d'IA) : à la charge du membre de confirmer "j'avais bon"
 * ou "à revoir" au final.
 */
export function matchKeywords(response: string, pointsCles: PointCle[], lang: Lang): KeywordMatchResult {
  const responseWords = tokenize(response, lang)
  const found: PointCle[] = []
  const missing: PointCle[] = []

  for (const pointCle of pointsCles) {
    const formulations = lang === 'ar' ? pointCle.ar : pointCle.fr
    const isFound = formulations.some((f) => phraseMatches(f, lang, responseWords))
    if (isFound) found.push(pointCle)
    else missing.push(pointCle)
  }

  return { found, missing }
}
