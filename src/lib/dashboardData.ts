import { supabase } from './supabase'
import { revisionChapitres, questionById } from './revisionContent'
import type { Profile, Lang, OrientationAttemptRow } from '../types/db'
import type { PosteRanking } from './orientationScoring'
import type { Reglement } from '../types/revision'

export interface MemberStats {
  userId: string
  fullName: string
  email: string
  questionsFaites: number
  tauxReussiteOlm: number | null
  tauxReussiteOnm: number | null
  chapitresFaibles: { chapitreId: string; titre: string; taux: number }[]
  derniereActivite: string | null
  orientationRanking: PosteRanking[] | null
}

interface AttemptRow {
  user_id: string
  question_id: string
  is_correct: boolean
  created_at: string
}

export async function fetchMembres(): Promise<Profile[]> {
  const { data } = await supabase.from('profiles').select('*').eq('role', 'membre').order('full_name')
  return (data as Profile[]) ?? []
}

async function fetchAllRevisionAttempts(): Promise<AttemptRow[]> {
  const { data } = await supabase
    .from('revision_attempts_log')
    .select('user_id, question_id, is_correct, created_at')
  return (data as AttemptRow[]) ?? []
}

async function fetchAllOrientationAttempts(): Promise<OrientationAttemptRow[]> {
  const { data } = await supabase
    .from('orientation_attempts')
    .select('*')
    .order('completed_at', { ascending: false })
  return (data as OrientationAttemptRow[]) ?? []
}

export async function buildMemberStats(membres: Profile[], lang: Lang): Promise<MemberStats[]> {
  const [attempts, orientationAttempts] = await Promise.all([
    fetchAllRevisionAttempts(),
    fetchAllOrientationAttempts(),
  ])

  return membres.map((m) => {
    const mine = attempts.filter((a) => a.user_id === m.id)
    const distinctQuestionIds = new Set(mine.map((a) => a.question_id))

    const byReglement: Record<Reglement, { correct: number; total: number }> = {
      olm: { correct: 0, total: 0 },
      onm: { correct: 0, total: 0 },
    }
    const byChapitre: Record<string, { correct: number; total: number }> = {}

    for (const a of mine) {
      const q = questionById(a.question_id)
      if (!q) continue
      byReglement[q.reglement].total++
      if (a.is_correct) byReglement[q.reglement].correct++
      byChapitre[q.chapitreId] ??= { correct: 0, total: 0 }
      byChapitre[q.chapitreId].total++
      if (a.is_correct) byChapitre[q.chapitreId].correct++
    }

    const chapitresFaibles = Object.entries(byChapitre)
      .map(([chapitreId, { correct, total }]) => ({
        chapitreId,
        taux: Math.round((correct / total) * 100),
        total,
      }))
      .filter((c) => c.total >= 2 && c.taux < 60)
      .sort((a, b) => a.taux - b.taux)
      .map((c) => ({
        chapitreId: c.chapitreId,
        titre: revisionChapitres.find((ch) => ch.id === c.chapitreId)?.titre[lang] ?? c.chapitreId,
        taux: c.taux,
      }))

    const lastRevisionDate = mine.reduce((max, a) => (a.created_at > max ? a.created_at : max), '')
    const myOrientation = orientationAttempts.filter((o) => o.user_id === m.id)
    const latestOrientation = myOrientation[0]
    const lastOrientationDate = latestOrientation?.completed_at ?? ''
    const derniereActivite =
      [lastRevisionDate, lastOrientationDate].filter(Boolean).sort().reverse()[0] ?? null

    return {
      userId: m.id,
      fullName: m.full_name,
      email: m.email,
      questionsFaites: distinctQuestionIds.size,
      tauxReussiteOlm: byReglement.olm.total > 0 ? Math.round((byReglement.olm.correct / byReglement.olm.total) * 100) : null,
      tauxReussiteOnm: byReglement.onm.total > 0 ? Math.round((byReglement.onm.correct / byReglement.onm.total) * 100) : null,
      chapitresFaibles,
      derniereActivite,
      orientationRanking: latestOrientation?.ranking ?? null,
    }
  })
}
