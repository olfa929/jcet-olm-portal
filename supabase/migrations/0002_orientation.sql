-- ============================================================================
-- Étape 3 : test d'orientation
-- ============================================================================

create table public.orientation_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  answers jsonb not null,
  scores jsonb not null,
  ranking jsonb not null,
  completed_at timestamptz not null default now()
);

alter table public.orientation_attempts enable row level security;

create policy "orientation_attempts_select_own_or_president"
  on public.orientation_attempts for select
  using ((select auth.uid()) = user_id or public.current_user_role() = 'president');

create policy "orientation_attempts_insert_own"
  on public.orientation_attempts for insert
  with check ((select auth.uid()) = user_id);

-- Pas de policy update/delete : une tentative est immuable une fois enregistrée.
-- Refaire le test crée une nouvelle ligne ; l'historique est conservé en entier.
