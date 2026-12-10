-- ============================================================================
-- Le test d'orientation est réservé au rôle "membre" : le Président et le
-- Secrétaire Général ne doivent pas pouvoir y participer, y compris en
-- appelant l'API directement (l'interface leur cache déjà le lien, mais ça
-- ne suffit pas : il faut aussi le bloquer côté base). Nécessite la
-- migration 0003 (private.current_user_role).
-- ============================================================================

drop policy if exists "orientation_attempts_insert_own" on public.orientation_attempts;

create policy "orientation_attempts_insert_own_membre_only"
  on public.orientation_attempts for insert
  with check ((select auth.uid()) = user_id and private.current_user_role() = 'membre');
