export type StatutPoste = 'elu' | 'designe' | 'de_droit'

export interface Bilingue {
  fr: string
  ar: string
}

export interface Poste {
  id: string
  statut: StatutPoste
  nom: Bilingue
  designation?: Bilingue
  responsabilites: Bilingue
  conditions: Bilingue
  reference: Bilingue
}

/** Les 4 postes proposés par le test d'orientation (jamais Président/SG, désignés en AG). */
export type PosteCible = 'tresorier' | 'vpfd' | 'vppre' | 'cj'

export type QuestionType = 'situation' | 'preference' | 'competence'

export interface OrientationOption {
  id: string
  posteId: PosteCible
  texte: Bilingue
}

export interface OrientationQuestion {
  id: string
  type: QuestionType
  texte: Bilingue
  reference?: Bilingue
  options: OrientationOption[]
}
