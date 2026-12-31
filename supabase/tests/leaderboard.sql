-- Checks 20261231020000_leaderboard_for_everyone.sql on a throwaway Postgres, never the live one.
-- Run from supabase/ with: psql -v ON_ERROR_STOP=1 -f tests/leaderboard.sql
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;

-- The live tables, rules and view, as they were before.
create table public.users (id uuid primary key, email varchar, full_name varchar, avatar_url text, broski_tokens int not null default 0);
create table public.user_xp (user_id uuid primary key references public.users(id), total_xp int not null default 0, level int not null default 1, streak_days int not null default 0);
alter table public.users enable row level security;
alter table public.user_xp enable row level security;
revoke all on public.users from anon, authenticated;
grant select (id, full_name, avatar_url, broski_tokens) on public.users to anon;
grant select on public.users to authenticated;
grant update (full_name, avatar_url) on public.users to authenticated;
create policy "own user" on public.users for select using (auth.uid() = id);
create policy "own user update" on public.users for update using (auth.uid() = id);
create policy "own xp" on public.user_xp for select using (auth.uid() = user_id);
create policy "users_anon_leaderboard_read" on public.users for select to anon using (true);
create policy "user_xp_anon_leaderboard_read" on public.user_xp for select to anon using (true);
create view public.leaderboard with (security_invoker = true) as
select coalesce(nullif(u.full_name::text, ''), 'Anonymous BROski') as display_name, u.avatar_url, ux.total_xp, ux.level, ux.streak_days,
  coalesce(u.broski_tokens, 0) as tokens, row_number() over (order by ux.total_xp desc) as rank
from public.user_xp ux join public.users u on u.id = ux.user_id order by ux.total_xp desc limit 50;

insert into public.users (id, email, full_name)
select ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'p' || n || '@example.com', name
from (values (1, 'Ada'), (2, 'Ben'), (3, 'p3@example.com'), (4, 'HVZ Smoke 20260729010508'), (5, 'Bro Throwaway'), (6, 'Not Started')) v(n, name);
insert into public.user_xp (user_id, total_xp)
select ('00000000-0000-0000-0000-00000000000' || n)::uuid, xp from (values (1, 300), (2, 200), (3, 100), (4, 30), (5, 30), (6, 0)) v(n, xp);

create function public.expect(label text, got text, want text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FAIL %: got %, want %', label, got, want; end if;
  raise notice 'ok  %', label;
end $$;
select set_config('test.uid', '00000000-0000-0000-0000-000000000002', false);

set role authenticated;
select expect('the old bug: a student saw only themselves', (select string_agg(rank || display_name, ',') from leaderboard), '1Ben');
reset role;

\i migrations/20261231020000_leaderboard_for_everyone.sql
-- Safe to run twice.
\i migrations/20261231020000_leaderboard_for_everyone.sql

set role authenticated;
select expect('a student sees everyone real, no tests, no emails',
  (select string_agg(rank || display_name, ',' order by rank) from leaderboard), '1Ada,2Ben,3Anonymous BROski');
select expect('but still only their own account', (select string_agg(full_name, ',') from users), 'Ben');
do $$ begin
  update users set hide_from_leaderboard = true;
  raise exception 'FAIL: a student changed who is hidden';
exception when insufficient_privilege then raise notice 'ok  students cannot change who is hidden'; end $$;
select expect('the leaderboard is look-only', has_table_privilege('leaderboard', 'insert, update, delete, truncate')::text, 'false');
reset role;
select set_config('test.uid', '', false);
set role anon;
select expect('a visitor sees the same list', (select count(*)::text from leaderboard), '3');
select expect('and can no longer read the accounts', (select count(*)::text || '|' || (select count(*) from user_xp) from (select id from users) u), '0|0');
reset role;
\echo ALL PASSED
