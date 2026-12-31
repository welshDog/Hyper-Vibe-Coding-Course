-- The leaderboard view read the tables with the visitor's own rights, so a signed-in
-- student only ever saw themselves. It now reads them itself and shows only what the
-- page needs, so the two rules that let any visitor read those tables can go.
-- Also hides test accounts, and never shows an email address as a name.

begin;

-- Students can't change this: they may only update full_name and avatar_url.
alter table public.users add column if not exists hide_from_leaderboard boolean not null default false;

update public.users set hide_from_leaderboard = true
where full_name like 'HVZ Smoke %' or full_name = 'Bro Throwaway';

create or replace view public.leaderboard with (security_invoker = false) as
select
  -- Sign-up uses the email as the name when none is given.
  case when nullif(trim(u.full_name), '') is null or u.full_name like '%@%' then 'Anonymous BROski'
       else u.full_name::text end as display_name,
  u.avatar_url,
  ux.total_xp,
  ux.level,
  ux.streak_days,
  coalesce(u.broski_tokens, 0) as tokens,
  row_number() over (order by ux.total_xp desc) as rank
from public.user_xp ux
join public.users u on u.id = ux.user_id
where ux.total_xp > 0 and not u.hide_from_leaderboard
order by ux.total_xp desc
limit 50;

-- It has the owner's rights now, so visitors may only look.
revoke all on public.leaderboard from public, anon, authenticated;
grant select on public.leaderboard to anon, authenticated;

drop policy if exists "users_anon_leaderboard_read" on public.users;
drop policy if exists "user_xp_anon_leaderboard_read" on public.user_xp;

commit;
