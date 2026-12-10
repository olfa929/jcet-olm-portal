-- ============================================================================
-- Étape 4 : module Révision — suivi de progression et historique.
-- Le contenu (chapitres, questions) vit dans des fichiers JSON du dépôt, pas
-- en base ; ces tables ne stockent que la progression de chaque membre.
-- ============================================================================

create type public.revision_status as enum ('new', 'learning', 'mastered');
create type public.revision_mode as enum ('qcm', 'texte_libre');

create table public.revision_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  status public.revision_status not null default 'new',
  consecutive_correct int not null default 0,
  last_attempt_at timestamptz not null default now(),
  unique (user_id, question_id)
);

create table public.revision_attempts_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  mode public.revision_mode not null,
  is_correct boolean not null,
  -- qcm : { "chosenOptionId": "b" } — texte_libre : { "reponse": "...", "pointsTrouves": [...], "pointsManquants": [...], "autoEvaluation": "bon"|"a_revoir" }
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.revision_progress enable row level security;
alter table public.revision_attempts_log enable row level security;

create index revision_progress_user_id_idx on public.revision_progress (user_id);
create index revision_attempts_log_user_id_idx on public.revision_attempts_log (user_id);

create policy "revision_progress_select_own_or_president"
  on public.revision_progress for select
  using ((select auth.uid()) = user_id or private.current_user_role() = 'president');

create policy "revision_progress_insert_own"
  on public.revision_progress for insert
  with check ((select auth.uid()) = user_id);

create policy "revision_progress_update_own"
  on public.revision_progress for update
  using ((select auth.uid()) = user_id);

create policy "revision_attempts_log_select_own_or_president"
  on public.revision_attempts_log for select
  using ((select auth.uid()) = user_id or private.current_user_role() = 'president');

create policy "revision_attempts_log_insert_own"
  on public.revision_attempts_log for insert
  with check ((select auth.uid()) = user_id);

-- Pas de policy update/delete sur le log : chaque tentative est immuable,
-- seule la ligne de revision_progress (l'état courant) évolue.
