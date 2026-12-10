-- ============================================================================
-- Durcissement optionnel, suite aux avertissements des Supabase Advisors
-- (sécurité + performance) relevés lors du checkup du 2026-12-10.
-- Aucun de ces points n'est une faille activement exploitable (voir le
-- détail donné à l'utilisateur en conversation) ; ceci nettoie les
-- avertissements pour repartir avec un dashboard Advisors propre.
-- ============================================================================

-- 1) Les fonctions SECURITY DEFINER internes (utilisées par les policies RLS
--    et par le trigger de signup) sont actuellement dans le schéma "public",
--    que PostgREST expose automatiquement comme endpoints RPC
--    (/rest/v1/rpc/...). On les déplace dans un schéma non exposé : le
--    déplacement ne change pas leur OID, donc les policies RLS existantes et
--    le trigger continuent de fonctionner sans être réécrits.
create schema if not exists private;
grant usage on schema private to authenticated, anon;

alter function public.current_user_role() set schema private;
alter function public.handle_new_user_invite_check() set schema private;

-- 2) Fusionne les deux policies SELECT permissives sur profiles en une seule
--    (avertissement "multiple_permissive_policies"), et utilise
--    (select auth.uid()) plutôt que auth.uid() pour que Postgres l'évalue
--    une fois par requête plutôt qu'une fois par ligne
--    (avertissement "auth_rls_initplan").
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_select_all_for_president" on public.profiles;

create policy "profiles_select_own_or_president"
  on public.profiles for select
  using ((select auth.uid()) = id or private.current_user_role() = 'president');

drop policy if exists "profiles_update_own" on public.profiles;

create policy "profiles_update_own"
  on public.profiles for update
  using ((select auth.uid()) = id);

-- 3) Index manquants sur les clés étrangères invite_codes.used_by et
--    orientation_attempts.user_id (avertissement "unindexed_foreign_keys").
create index if not exists invite_codes_used_by_idx on public.invite_codes (used_by);
create index if not exists orientation_attempts_user_id_idx on public.orientation_attempts (user_id);
