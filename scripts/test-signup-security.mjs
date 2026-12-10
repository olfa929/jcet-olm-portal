// Teste les 4 scénarios de sécurité de l'inscription contre un vrai projet
// Supabase, directement via l'API publique (comme le ferait un attaquant
// qui n'utilise pas le front) :
//
//   1. inscription sans code d'invitation            -> doit échouer
//   2. inscription avec un mauvais code               -> doit échouer
//   3. inscription avec le bon code, 2e fois (déjà
//      utilisé par le test 4 ou un run précédent)     -> doit échouer
//   4. inscription en essayant de se déclarer
//      "president" dans les métadonnées               -> doit réussir,
//      MAIS le rôle du profil créé doit rester 'membre'
//
// Préparation (dans le SQL Editor Supabase, PAS depuis ce script) :
//   select public.admin_create_invite_code('test1@example.com', 'membre');
//   select public.admin_create_invite_code('test2@example.com', 'membre');
// Notez les deux codes renvoyés, puis lancez :
//   node scripts/test-signup-security.mjs test1@example.com <code1> test2@example.com <code2>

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

const [email1, code1, email2, code2] = process.argv.slice(2)
if (!email1 || !code1 || !email2 || !code2) {
  console.error(
    'Usage: node scripts/test-signup-security.mjs <email1> <code1> <email2> <code2>\n' +
      'email1/code1 et email2/code2 doivent être deux invitations fraîches et non utilisées,\n' +
      'créées via select public.admin_create_invite_code(...) dans le SQL Editor Supabase.',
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

async function signUp(email, password, data) {
  const client = createClient(url, publishableKey)
  const { data: res, error } = await client.auth.signUp({ email, password, options: { data } })
  return { client, res, error }
}

async function main() {
  const password = 'TestSecurite!2026'

  // 1. Sans code d'invitation.
  {
    const randomEmail = `no-code-${Date.now()}@example.com`
    const { error } = await signUp(randomEmail, password, { full_name: 'Sans Code' })
    report('Inscription sans code', !!error, error ? error.message : 'signup accepté à tort')
  }

  // 2. Mauvais code pour un email qui a bien une invitation valide (email1),
  //    mais avec une valeur de code erronée.
  {
    const { error } = await signUp(email1, password, {
      full_name: 'Mauvais Code',
      invite_code: 'CECI-EST-UN-FAUX-CODE',
    })
    report('Inscription avec un mauvais code', !!error, error ? error.message : 'signup accepté à tort')
  }

  // 3. Le bon code, utilisé une 1ère fois : doit réussir.
  {
    const { error } = await signUp(email1, password, {
      full_name: 'Bon Code Premier Usage',
      invite_code: code1,
    })
    report('Inscription avec le bon code (1er usage)', !error, error ? error.message : undefined)
  }

  // 3bis. Le même code, réutilisé : doit échouer (déjà marqué used = true).
  {
    const retryEmail = email1 // même email, le code est déjà consommé pour cet email
    const { error } = await signUp(retryEmail, password + 'x', {
      full_name: 'Code Déjà Utilisé',
      invite_code: code1,
    })
    report('Réinscription avec un code déjà utilisé', !!error, error ? error.message : 'signup accepté à tort')
  }

  // 4. Tentative d'auto-déclaration du rôle "president" avec un code 'membre' valide.
  {
    const { client, res, error } = await signUp(email2, password, {
      full_name: 'Tentative Président',
      invite_code: code2,
      role: 'president', // doit être totalement ignoré par le trigger
    })

    if (error) {
      report('Inscription avec code valide (test auto-déclaration rôle)', false, error.message)
    } else {
      const userId = res.user?.id
      const { data: profile, error: profileError } = await client
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single()

      if (profileError || !profile) {
        report('Lecture du profil après inscription', false, profileError?.message)
      } else {
        report(
          'Rôle ignoré malgré la tentative d’auto-déclaration "president"',
          profile.role === 'membre',
          `rôle obtenu = ${profile.role}`,
        )
      }
    }
  }

  console.log(`\n${passed} test(s) OK, ${failed} test(s) en échec.`)
  process.exit(failed > 0 ? 1 : 0)
}

main()
