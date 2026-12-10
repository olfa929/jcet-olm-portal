import type { Bilingue } from './content'

export type Reglement = 'olm' | 'onm'

export interface RevisionChapitre {
  id: string
  reglement: Reglement
  titre: Bilingue
  reference: Bilingue
  /** Uniquement significatif pour l'ONM : fait partie du parcours "Essentiel" par défaut. */
  essentiel?: boolean
  /** Note d'information affichée en tête de chapitre, non notée (ex. incohérence connue du texte source). */
  noteInfo?: Bilingue
}

export interface QcmOption {
  id: string
  texte: Bilingue
}

export interface QcmQuestion {
  id: string
  reglement: Reglement
  chapitreId: string
  type: 'qcm'
  essentiel?: boolean
  question: Bilingue
  options: QcmOption[]
  bonneReponseId: string
  explication: Bilingue
  reference: Bilingue
}

/** Un point-clé attendu dans une réponse libre : plusieurs formulations équivalentes acceptées. */
export interface PointCle {
  fr: string[]
  ar: string[]
}

export interface TexteLibreQuestion {
  id: string
  reglement: Reglement
  chapitreId: string
  type: 'texte_libre'
  essentiel?: boolean
  question: Bilingue
  reponseModele: Bilingue
  pointsCles: PointCle[]
  reference: Bilingue
}

export type RevisionQuestion = QcmQuestion | TexteLibreQuestion
