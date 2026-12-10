# Portail OLM — JCET

Site d'orientation vers les postes du Comité de l'OLM et de révision du
règlement, pour préparer l'Assemblée Générale Élective. Source unique de
vérité : *Statuts de la JCET, version avril 2024* (RI de l'ONM pages 17-26,
RI de l'OLM pages 27-32).

Stack : Vite + React + TypeScript + Tailwind CSS, Supabase (auth + base),
déploiement Vercel.

## 1. Créer le projet Supabase

1. Allez sur [supabase.com](https://supabase.com), créez un nouveau projet
   (région proche, ex. `eu-central-1` ou `eu-west-2`). Notez le mot de passe
   de base de données généré (gardez-le en lieu sûr, pas besoin dans ce repo).
2. **Désactiver la confirmation par email** (le code d'invitation la
   remplace) : *Authentication* → *Sign In / Providers* → *Email* →
   désactivez *Confirm email*.
3. Récupérez les clés : *Project Settings* → *API Keys* :
   - `Project URL` → `VITE_SUPABASE_URL`
   - clé **publishable** (`sb_publishable_...`) → `VITE_SUPABASE_PUBLISHABLE_KEY`
     (c'est le remplaçant de l'ancienne clé `anon`, affichée comme "legacy"
     dans le dashboard — utilisez bien la nouvelle, l'ancienne sera désactivée)
   - **Ne copiez jamais la clé `secret`** (`sb_secret_...`, l'équivalent du
     `service_role`) dans ce dépôt ni dans le front : elle contourne toute
     la sécurité (RLS) qu'on met en place.
4. Copiez `.env.local.example` en `.env.local` et remplissez ces deux
   valeurs.
5. Ouvrez *SQL Editor* dans Supabase, collez le contenu de
   `supabase/migrations/0001_auth_security.sql`, et exécutez-le. Ce script
   crée :
   - la table `profiles` (un profil par utilisateur, rôle `president` /
     `secretaire_general` / `membre`) ;
   - la table `invite_codes` (jamais lisible depuis le front) ;
   - un **trigger sur `auth.users`** qui refuse toute inscription sans
     couple email + code valide et non utilisé, quelle que soit la façon
     dont l'inscription a été déclenchée (front, appel direct à l'API...) ;
   - les policies RLS (chacun voit/modifie ses données, le Président lit
     tout en lecture seule, personne ne peut changer son propre rôle).

## 2. Lancer le site en local

```bash
npm install
npm run dev
```

## 3. Ajouter un membre (code d'invitation)

Les inscriptions sont fermées : seules les personnes ayant un code valable
peuvent créer un compte. Pour en générer un, dans le *SQL Editor* Supabase
(jamais depuis le front) :

```sql
select public.admin_create_invite_code('email.du.membre@exemple.com', 'membre');
-- rôles possibles : 'president', 'secretaire_general', 'membre'
```

La fonction renvoie le code généré (ex. `a1b2c3d4e5f6`) : transmettez-le à la
personne avec l'email exact utilisé. Elle devra saisir ce même email, ce code
et un mot de passe sur la page d'inscription.

Pour le Président et le Secrétaire Général déjà connus, lancez la même
commande avec `'president'` / `'secretaire_general'` et leurs emails.

## 3bis. Vérifier la sécurité de l'inscription

Un script teste directement contre votre projet (sans passer par l'interface,
comme le ferait quelqu'un appelant l'API Supabase à la main) les 4 scénarios
exigés : inscription sans code, avec un mauvais code, avec un code déjà
utilisé, et en essayant de se déclarer "president" soi-même.

Créez d'abord deux invitations fraîches dans le *SQL Editor* :

```sql
select public.admin_create_invite_code('test1@example.com', 'membre');
select public.admin_create_invite_code('test2@example.com', 'membre');
```

Puis lancez (en remplaçant par les deux codes obtenus) :

```bash
node scripts/test-signup-security.mjs test1@example.com <code1> test2@example.com <code2>
```

Les 4 tests doivent afficher `✅ PASS`. Supprimez ensuite ces deux comptes de
test depuis *Authentication* → *Users* dans le dashboard Supabase.

## 4. Mot de passe oublié

La page *Mot de passe oublié* appelle
`supabase.auth.resetPasswordForEmail(email, { redirectTo: .../reinitialiser-mot-de-passe })`.
Supabase envoie un email avec un lien magique ; en cliquant, l'utilisateur
arrive sur `/reinitialiser-mot-de-passe` avec une session temporaire, et peut
y saisir un nouveau mot de passe (`supabase.auth.updateUser({ password })`).

Deux réglages à vérifier dans Supabase (*Authentication* → *URL
Configuration*) une fois le nom de domaine Vercel connu :
- **Site URL** : l'URL de production du site.
- **Redirect URLs** : ajoutez `https://votre-domaine.vercel.app/reinitialiser-mot-de-passe`
  (et l'équivalent `http://localhost:5173/...` pour le développement).

Note : la désactivation de la confirmation d'email (étape 1.2) ne désactive
**pas** les emails de réinitialisation de mot de passe — ce sont deux
mécanismes distincts dans Supabase. Sur le plan gratuit, Supabase limite
l'envoi d'emails (quelques envois par heure) ; pour un usage réel, configurez
un fournisseur SMTP dans *Project Settings* → *Auth* → *SMTP Settings*.

## 5. Corriger une question

- **Fiches de postes** : `src/content/postes.json`.
- **Test d'orientation** : `src/content/orientation-questions.json` — 16
  questions, chacune avec 4 options (une par poste : `tresorier`, `vpfd`,
  `vppre`, `cj`). Chaque option a un texte `fr` et `ar` ; il suffit de
  modifier le texte, sans toucher au score (le score est calculé par
  `src/lib/orientationScoring.ts` : 1er choix = +3, 2e choix = +1, jamais de
  points codés en dur par question).
- Après toute modification du fichier de questions, lancez `npm run test` :
  un test automatique (`src/lib/orientationScoring.test.ts`) vérifie que
  chaque question propose exactement une option par poste et que chacun des
  4 postes peut arriver seul en tête du classement — s'il échoue, c'est que
  la question modifiée casse l'équilibre du test.
- **Révision du règlement** : `src/content/revision/chapitres.json` (titre,
  référence, `essentiel` pour l'ONM, `noteInfo` pour une mise en garde
  affichée sans être notée) et un fichier par chapitre sous
  `src/content/revision/olm/` et `src/content/revision/onm/`. Chaque question
  a `type: "qcm"` (avec `options` et `bonneReponseId`) ou `type: "texte_libre"`
  (avec `reponseModele` et `pointsCles` — liste de formulations acceptées,
  utile pour corriger ou ajouter un synonyme). Après toute modification,
  lancez `npm run test` : `revisionContent.test.ts` vérifie que chaque
  chapitre a une référence, que chaque QCM a une bonne réponse valide, et
  qu'aucune question ne porte sur le point connu comme incohérent
  (VPE de zone, art. 4.5.2 vs 11.3.1.2 du RI ONM).

## 6. Déploiement

*(Détaillé à la fin du projet : import du repo sur Vercel, variables
d'environnement `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` dans les
réglages du projet Vercel.)*
