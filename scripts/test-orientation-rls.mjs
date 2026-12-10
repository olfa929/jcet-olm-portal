// Vérifie, directement contre un vrai projet Supabase, que :
//   1. un membre voit ses propres résultats d'orientation, jamais ceux d'un autre membre ;
//   2. un membre ne peut pas insérer un résultat au nom d'un autre (usurpation de user_id) ;
//   3. le Président et le Secrétaire Général ne peuvent PAS passer le test (insertion refusée) ;
//   4. le Président PEUT lire tous les résultats, mais ne peut PAS les modifier.
//
// Préparation (SQL Editor Supabase) : créez 4 invitations fraîches —
//   select public.admin_create_invite_code('<email>', 'membre');       (x2, membre A et B)
//   select public.admin_create_invite_code('<email>', 'president');
//   select public.admin_create_invite_code('<email>', 'secretaire_general');
// Puis : node scripts/test-orientation-rls.mjs \
//   <emailMembreA> <codeMembreA> <emailMembreB> <codeMembreB> \
//   <emailPresident> <codePresident> <emailSG> <codeSG>

import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

function loadEnvLocal() {
  try {
    const content = readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    for (const line of content.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq === -1) continue
      process.env[trimmed.slice(0, eq)] ??= trimmed.slice(eq + 1)
    }
  } catch {
    // .env.local absent : on suppose que les variables sont déjà dans l'environnement.
  }
}

loadEnvLocal()

const url = process.env.VITE_SUPABASE_URL
const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !publishableKey) {
  console.error('VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY introuvables (.env.local).')
  process.exit(1)
}

const [emailA, codeA, emailB, codeB, emailPres, codePres, emailSg, codeSg] = process.argv.slice(2)
if (!emailA || !codeA || !emailB || !codeB || !emailPres || !codePres || !emailSg || !codeSg) {
  console.error(
    'Usage: node scripts/test-orientation-rls.mjs <emailA> <codeA> <emailB> <codeB> <emailPres> <codePres> <emailSg> <codeSg>',
  )
  process.exit(1)
}

let passed = 0
let failed = 0
function report(name, ok, detail) {
  console.log(`${ok ? '✅ PASS' : '❌ FAIL'} — ${name}${detail ? `  (${detail})` : ''}`)
  if (ok) passed++
  else failed++
}

const password = 'TestRLS!2026'
const dummyAnswer = { questionId: 'q1', firstChoice: 'tresorier', secondChoice: 'vpfd' }
const dummyScores = { tresorier: 3, vpfd: 1, vppre: 0, cj: 0 }
const dummyRanking = [
  { posteId: 'tresorier', score: 3, pct: 6, rank: 1, exAequo: false },
  { posteId: 'vpfd', score: 1, pct: 2, rank: 2, exAequo: false },
  { posteId: 'vppre', score: 0, pct: 0, rank: 3, exAequo: true },
  { posteId: 'cj', score: 0, pct: 0, rank: 3, exAequo: true },
]

async function signUpClient(email, code, fullName) {
  const client = createClient(url, publishableKey)
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, invite_code: code } },
  })
  if (error) throw new Error(`Échec inscription ${email} : ${error.message}`)
  return { client, userId: data.user.id }
}

async function insertAttempt(client, userId) {
  return client
    .from('orientation_attempts')
    .insert({ user_id: userId, answers: [dummyAnswer], scores: dummyScores, ranking: dummyRanking })
    .select()
}

async function main() {
  const { client: clientA, userId: userIdA } = await signUpClient(emailA, codeA, 'Membre A')
  const { client: clientB, userId: userIdB } = await signUpClient(emailB, codeB, 'Membre B')
  const { client: clientPres } = await signUpClient(emailPres, codePres, 'President Test')
  const { client: clientSg } = await signUpClient(emailSg, codeSg, 'SG Test')

  // 1. Membre A insère sa propre tentative.
  {
    const { error } = await insertAttempt(clientA, userIdA)
    report('Membre A peut insérer sa propre tentative', !error, error?.message)
  }

  // 2. Membre B insère la sienne (pour vérifier ensuite que le Président voit bien les deux).
  {
    const { error } = await insertAttempt(clientB, userIdB)
    report('Membre B peut insérer sa propre tentative', !error, error?.message)
  }

  // 3. Membre B ne doit voir QUE sa propre tentative, jamais celle de A.
  {
    const { data, error } = await clientB.from('orientation_attempts').select('user_id')
    const onlyOwn = !error && data?.length === 1 && data[0].user_id === userIdB
    report('Membre B ne voit que ses propres résultats (pas ceux de A)', onlyOwn, error?.message ?? `rows=${data?.length}`)
  }
  {
    const { data, error } = await clientA.from('orientation_attempts').select('user_id')
    const onlyOwn = !error && data?.length === 1 && data[0].user_id === userIdA
    report('Membre A ne voit que ses propres résultats (pas ceux de B)', onlyOwn, error?.message ?? `rows=${data?.length}`)
  }

  // 4. Membre B tente d'usurper l'identité de A (user_id = A) : doit échouer.
  {
    const { error } = await insertAttempt(clientB, userIdA)
    report("Membre B ne peut pas insérer un résultat au nom de A (usurpation)", !!error, error ? 'refusé comme attendu' : 'accepté à tort')
  }

  // 5. Le Président ne peut PAS passer le test (insertion refusée par la policy).
  {
    const { data: presUser } = await clientPres.auth.getUser()
    const { error } = await insertAttempt(clientPres, presUser.user.id)
    report('Le Président ne peut pas insérer une tentative (rôle non-membre)', !!error, error ? 'refusé comme attendu' : 'accepté à tort')
  }

  // 6. Le Secrétaire Général ne peut PAS passer le test non plus.
  {
    const { data: sgUser } = await clientSg.auth.getUser()
    const { error } = await insertAttempt(clientSg, sgUser.user.id)
    report('Le Secrétaire Général ne peut pas insérer une tentative (rôle non-membre)', !!error, error ? 'refusé comme attendu' : 'accepté à tort')
  }

  // 7. Le Président peut LIRE tous les résultats (au moins ceux de A et B).
  {
    const { data, error } = await clientPres.from('orientation_attempts').select('user_id')
    const seesBoth = !error && [userIdA, userIdB].every((id) => data?.some((r) => r.user_id === id))
    report('Le Président peut lire les résultats de tous les membres', seesBoth, error?.message ?? `rows=${data?.length}`)
  }

  // 8. Le Président ne peut PAS modifier un résultat (aucune policy UPDATE).
  {
    const { data: rows } = await clientPres.from('orientation_attempts').select('id').eq('user_id', userIdA).limit(1)
    const targetId = rows?.[0]?.id
    const { error, data: updated } = await clientPres
      .from('orientation_attempts')
      .update({ scores: { tresorier: 999, vpfd: 0, vppre: 0, cj: 0 } })
      .eq('id', targetId)
      .select()
    const blocked = !error && (!updated || updated.length === 0) // RLS sans policy UPDATE => 0 ligne affectée, pas d'erreur
    report('Le Président ne peut pas modifier un résultat de membre', blocked, error?.message ?? `lignes modifiées=${updated?.length}`)
  }

  console.log(`\n${passed} test(s) OK, ${failed} test(s) en échec.`)
  console.log('\n⚠️  Pensez à supprimer les 4 comptes de test depuis Authentication → Users dans le dashboard Supabase.')
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
