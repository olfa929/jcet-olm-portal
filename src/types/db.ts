import type { OrientationAnswer, PosteRanking } from '../lib/orientationScoring'
import type { PosteCible } from './content'

export type Role = 'president' | 'secretaire_general' | 'membre'
export type Lang = 'fr' | 'ar'

export interface Profile {
  id: string
  email: string
  role: Role
  full_name: string
  lang_pref: Lang
  created_at: string
}

export interface OrientationAttemptRow {
  id: string
  user_id: string
  answers: OrientationAnswer[]
  scores: Record<PosteCible, number>
  ranking: PosteRanking[]
  completed_at: string
}
