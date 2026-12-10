import chapitresData from '../content/revision/chapitres.json'
import olmIntro from '../content/revision/olm/intro.json'
import olmAdherent from '../content/revision/olm/adherent.json'
import olmAg from '../content/revision/olm/ag.json'
import olmComite from '../content/revision/olm/comite.json'
import olmEligibilite from '../content/revision/olm/eligibilite.json'
import olmCandidatures from '../content/revision/olm/candidatures.json'
import olmDemission from '../content/revision/olm/demission.json'
import olmAnnulation from '../content/revision/olm/annulation.json'
import olmProcedureAg from '../content/revision/olm/procedure-ag.json'
import olmDivers from '../content/revision/olm/divers.json'
import onmOlmAdmission from '../content/revision/onm/olm-admission.json'
import onmCotisationFinances from '../content/revision/onm/cotisation-finances.json'
import onmCommissaires from '../content/revision/onm/commissaires.json'
import onmComiteExecutif from '../content/revision/onm/comite-executif.json'
import onmDelegationPresident from '../content/revision/onm/delegation-president.json'
import onmPastPresident from '../content/revision/onm/past-president.json'
import onmManifestations from '../content/revision/onm/manifestations.json'
import onmReunionsNationales from '../content/revision/onm/reunions-nationales.json'
import onmModalitesVote from '../content/revision/onm/modalites-vote.json'
import onmProcedureAg from '../content/revision/onm/procedure-ag.json'
import onmZones from '../content/revision/onm/zones.json'
import type { Reglement, RevisionChapitre, RevisionQuestion } from '../types/revision'

export const revisionChapitres = chapitresData as RevisionChapitre[]

export const revisionQuestions: RevisionQuestion[] = [
  ...(olmIntro as RevisionQuestion[]),
  ...(olmAdherent as RevisionQuestion[]),
  ...(olmAg as RevisionQuestion[]),
  ...(olmComite as RevisionQuestion[]),
  ...(olmEligibilite as RevisionQuestion[]),
  ...(olmCandidatures as RevisionQuestion[]),
  ...(olmDemission as RevisionQuestion[]),
  ...(olmAnnulation as RevisionQuestion[]),
  ...(olmProcedureAg as RevisionQuestion[]),
  ...(olmDivers as RevisionQuestion[]),
  ...(onmOlmAdmission as RevisionQuestion[]),
  ...(onmCotisationFinances as RevisionQuestion[]),
  ...(onmCommissaires as RevisionQuestion[]),
  ...(onmComiteExecutif as RevisionQuestion[]),
  ...(onmDelegationPresident as RevisionQuestion[]),
  ...(onmPastPresident as RevisionQuestion[]),
  ...(onmManifestations as RevisionQuestion[]),
  ...(onmReunionsNationales as RevisionQuestion[]),
  ...(onmModalitesVote as RevisionQuestion[]),
  ...(onmProcedureAg as RevisionQuestion[]),
  ...(onmZones as RevisionQuestion[]),
]

export function chapitresFor(reglement: Reglement): RevisionChapitre[] {
  return revisionChapitres.filter((c) => c.reglement === reglement)
}

export function questionsForChapitre(chapitreId: string): RevisionQuestion[] {
  return revisionQuestions.filter((q) => q.chapitreId === chapitreId)
}

export function questionById(id: string): RevisionQuestion | undefined {
  return revisionQuestions.find((q) => q.id === id)
}
