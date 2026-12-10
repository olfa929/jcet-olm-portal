import postesData from '../content/postes.json'
import type { Poste, PosteCible } from '../types/content'
import type { Lang } from '../types/db'

const postes = postesData as Poste[]

/** Les 4 postes ciblés par le test d'orientation utilisent des id courts (tresorier, vpfd, vppre, cj)
 *  alors que les fiches de postes (src/content/postes.json) utilisent des id longs et explicites.
 *  Cette correspondance évite de dupliquer les noms des postes à deux endroits. */
const POSTE_CIBLE_TO_POSTE_ID: Record<PosteCible, string> = {
  tresorier: 'tresorier',
  vpfd: 'vp_formation_developpement',
  vppre: 'vp_programmes_relations_exterieures',
  cj: 'conseiller_juridique',
}

export function getPosteNom(posteId: PosteCible, lang: Lang): string {
  const poste = postes.find((p) => p.id === POSTE_CIBLE_TO_POSTE_ID[posteId])
  return poste ? poste.nom[lang] : posteId
}
