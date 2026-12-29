-- Students could change their own XP and mark lessons finished straight through the
-- API, which also unlocked the certificate. From now on they can only read these two
-- tables. XP and completions are written by complete_module() and complete_quest(),
-- which run as the owner and do not need these permissions.
begin;

drop policy if exists "Users can insert their own xp row" on public.user_xp;
drop policy if exists "Users can update their own xp row" on public.user_xp;

drop policy if exists "users_own_completions" on public.module_completions;
create policy "users_own_completions" on public.module_completions
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update, delete, truncate, references, trigger
  on public.user_xp, public.module_completions
  from public, anon, authenticated;

commit;
