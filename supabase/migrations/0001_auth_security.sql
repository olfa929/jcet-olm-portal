-- ============================================================================
-- Étape 1 : comptes & sécurité
-- Portail OLM — JCET
--
-- Principe de sécurité central : la vérification du code d'invitation est
-- faite par un TRIGGER sur auth.users (et non par une fonction RPC que le
-- front appellerait "en plus"). Toute ligne insérée dans auth.users sans
-- couple (email, code) valide et non utilisé fait échouer la transaction
-- entière -- donc l'inscription elle-même -- quel que soit le client qui a
-- appelé l'API (front officiel, curl direct, Postman...). Le rôle attribué
-- au profil vient uniquement de invite_codes.role ; aucune valeur envoyée
-- par le client (ex. raw_user_meta_data->>'role') n'est jamais lue.
-- ============================================================================

create extension if not exists pgcrypto;

create type public.role_type as enum ('president', 'secretaire_general', 'membre');
create type public.lang_type as enum ('fr', 'ar');

-- ----------------------------------------------------------------------------
-- Table profiles : un profil par utilisateur auth, le rôle est posé une fois
-- par le trigger de signup et ne peut plus être changé que par le service_role.
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role public.role_type not null,
  full_name text not null default '',
  lang_pref public.lang_type not null default 'fr',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- ----------------------------------------------------------------------------
-- Table invite_codes : liste fermée des personnes autorisées à s'inscrire.
-- Jamais exposée en lecture au front (anon/authenticated) : seule la
-- fonction SECURITY DEFINER du trigger peut la lire/écrire.
-- ----------------------------------------------------------------------------
create table public.invite_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code text not null,
  role public.role_type not null,
  used boolean not null default false,
  used_by uuid references auth.users (id),
  used_at timestamptz,
  created_at timestamptz not null default now(),
  unique (email, code)
);

alter table public.invite_codes enable row level security;
-- Aucune policy n'est créée pour invite_codes : RLS activé + 0 policy = accès
-- refusé à tout rôle "authenticated" ou "anon". Seul le propriétaire de la
-- fonction SECURITY DEFINER (postgres) peut la lire, en bypassant RLS.

-- ----------------------------------------------------------------------------
-- Fonction utilitaire : rôle de l'utilisateur courant, sans déclencher de
-- récursion RLS sur profiles (elle-même tourne en SECURITY DEFINER).
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.role_type
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ----------------------------------------------------------------------------
-- Trigger de validation à l'inscription.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user_invite_check()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_invite record;
begin
  v_code := trim(coalesce(new.raw_user_meta_data->>'invite_code', ''));

  if v_code = '' then
    raise exception 'INVITE_CODE_REQUIRED';
  end if;

  select * into v_invite
  from public.invite_codes
  where lower(email) = lower(new.email)
    and code = v_code
    and used = false
  for update;

  if v_invite is null then
    raise exception 'INVALID_OR_USED_INVITE_CODE';
  end if;

  update public.invite_codes
  set used = true, used_by = new.id, used_at = now()
  where id = v_invite.id;

  -- Le rôle vient exclusivement de v_invite.role, jamais de new.raw_user_meta_data.
  insert into public.profiles (id, email, role, full_name, lang_pref)
  values (
    new.id,
    new.email,
    v_invite.role,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'fr'
  );

  return new;
end;
$$;

create trigger on_auth_user_created_invite_check
  after insert on auth.users
  for each row execute function public.handle_new_user_invite_check();

-- ----------------------------------------------------------------------------
-- RLS : profiles
-- ----------------------------------------------------------------------------
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_select_all_for_president"
  on public.profiles for select
  using (public.current_user_role() = 'president');

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- Verrou au niveau colonne : même la ligne qui m'appartient, je ne peux pas
-- modifier ma propre colonne "role". Plus robuste qu'une policy, car elle ne
-- dépend d'aucune logique applicative.
revoke update on public.profiles from authenticated;
grant update (full_name, lang_pref) on public.profiles to authenticated;

-- INSERT/DELETE sur profiles restent sans policy -> refusés pour authenticated.
-- La seule insertion possible est celle du trigger (SECURITY DEFINER, owner postgres).

-- ----------------------------------------------------------------------------
-- Fonction d'administration : génère un code d'invitation pour un email et un
-- rôle donnés. À appeler UNIQUEMENT depuis le SQL Editor de Supabase (session
-- postgres / service_role) — jamais exposée aux rôles anon/authenticated,
-- sinon un membre pourrait se créer lui-même un code "president".
-- ----------------------------------------------------------------------------
create or replace function public.admin_create_invite_code(p_email text, p_role public.role_type)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_code text;
begin
  v_code := encode(gen_random_bytes(6), 'hex');
  insert into public.invite_codes (email, code, role)
  values (lower(trim(p_email)), v_code, p_role);
  return v_code;
end;
$$;

revoke all on function public.admin_create_invite_code(text, public.role_type) from public, anon, authenticated;
