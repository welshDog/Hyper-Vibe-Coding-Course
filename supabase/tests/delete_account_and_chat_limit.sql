-- Checks delete_my_account and use_pet_chat (20261231040000, 20261231050000 and 20261231060000)
-- on a throwaway Postgres, never the live one.
-- Run from supabase/ with: psql -v ON_ERROR_STOP=1 -f tests/delete_account_and_chat_limit.sql
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text unique);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;

-- The live links between tables, with the same delete rules.
create table public.users (id uuid primary key references auth.users(id) on delete cascade, email text, role text default 'student', subscription_status text);
create table public.pets (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade);
create table public.shop_purchases (user_id uuid references public.users(id) on delete cascade, used_on_pet_id uuid references public.pets(id));
create table public.token_transactions (user_id uuid references public.users(id) on delete cascade, reason text, created_at timestamptz default now());
create table public.module_completions (user_id uuid references auth.users(id) on delete cascade);
create table public.payments (user_id uuid references public.users(id) on delete cascade, user_email text);
create table public.referrals (id uuid primary key default gen_random_uuid(), referrer_user_id uuid not null references public.users(id) on delete cascade,
  referred_user_id uuid references public.users(id) on delete set null, referred_email text not null, unique (referrer_user_id, referred_email));
create table public.waitlist (email text); create table public.early_access_signups (email text);
create table public.pending_enrollments (email text); create table public.pending_purchases (email text);
create table public.mc_missions (title text, user_id uuid);

create function public.expect(label text, got text, want text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FAIL %: got %, want %', label, got, want; end if;
  raise notice 'ok  %', label;
end $$;
create function public.person(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000000' || n)::uuid $$;
insert into auth.users select person(n), 'P' || n || '@example.com' from generate_series(1, 4) n;
insert into public.users (id, email) select id, email from auth.users;
insert into pets (user_id) select person(n) from generate_series(1, 2) n;
insert into shop_purchases select user_id, id from pets;
insert into token_transactions (user_id, reason) select person(n), 'shop_purchase' from generate_series(1, 2) n;
insert into module_completions select person(n) from generate_series(1, 2) n;
insert into payments select person(n), 'p' || n || '@example.com' from generate_series(1, 2) n;
insert into payments values (null, 'P1@example.com');
insert into referrals (referrer_user_id, referred_user_id, referred_email) values (person(2), person(1), 'p1@example.com'), (person(1), person(3), 'p3@example.com');
insert into waitlist values ('p1@example.com'), ('p2@example.com');
insert into early_access_signups select email from waitlist; insert into pending_enrollments select email from waitlist; insert into pending_purchases select email from waitlist;
insert into mc_missions values ('one', person(1));

\i migrations/20261231040000_delete_my_account.sql
\i migrations/20261231050000_pet_chat_limit.sql
\i migrations/20261231060000_delete_account_and_chat_gaps.sql
-- Safe to run twice.
\i migrations/20261231060000_delete_account_and_chat_gaps.sql

-- Chat limit
select set_config('test.uid', person(1)::text, false);
set role authenticated;
select expect('30 messages go through, then it stops', (select count(*) filter (where use_pet_chat())::text || ' of ' || count(*) from generate_series(1, 35)), '30 of 35');
select set_config('test.uid', person(2)::text, false);
select expect('someone else still can', use_pet_chat()::text, 'true');
do $$ begin
  delete from pet_chat_usage;
  raise exception 'FAIL: a student reset their own count';
exception when insufficient_privilege then raise notice 'ok  students cannot reset their count'; end $$;
reset role;
update pet_chat_usage set day = day - 1 where user_id = person(1);
select set_config('test.uid', person(1)::text, false);
select expect('it starts again the next day', use_pet_chat()::text, 'true');
select expect('and old days are cleared', (select count(*)::text from pet_chat_usage where user_id = person(1)), '1');
select expect('the site count matches what was sent', (select used::text from pet_chat_days), '32');
update pet_chat_days set used = 499;
select expect('message 500 goes through', use_pet_chat()::text, 'true');
select expect('the whole site stops at 500', use_pet_chat()::text, 'false');
select set_config('test.uid', '', false);
select expect('signed out gets none', use_pet_chat()::text, 'false');

-- Deleting
select expect('signed out deletes nothing', delete_my_account()->>'error', 'unauthorized');
set role anon;
do $$ begin
  perform delete_my_account();
  raise exception 'FAIL: a visitor could call it';
exception when insufficient_privilege then raise notice 'ok  visitors cannot call it'; end $$;
reset role;
update users set role = 'admin' where id = person(3);
select set_config('test.uid', person(3)::text, false);
select expect('an admin is refused', delete_my_account()->>'error', 'admin');
insert into token_transactions (user_id, reason) values (person(4), '💰 builder tier purchase — Stripe price price_1TbUjT2LoEeIEPVECfWtHePf');
update users set subscription_status = 'refunded' where id = person(4);
select set_config('test.uid', person(4)::text, false);
select expect('a monthly plan is refused, even after another refund', delete_my_account()->>'error', 'monthly_plan');
select expect('and nobody was deleted', (select count(*)::text from auth.users), '4');
-- They still own a one-off plan, so the status says active.
update users set subscription_status = 'active' where id = person(4);
update token_transactions set created_at = now() - interval '46 days' where user_id = person(4);
select expect('once it has ended they can', delete_my_account()->>'deleted', 'true');

select set_config('test.uid', person(1)::text, false);
set role authenticated;
select expect('a student deletes their account', delete_my_account()->>'deleted', 'true');
select expect('a second press does no harm', delete_my_account()->>'error', 'unauthorized');
reset role;
select expect('nothing with their id or email is left', concat_ws(',',
  (select count(*) from auth.users where id = person(1)), (select count(*) from users where id = person(1)),
  (select count(*) from pets where user_id = person(1)), (select count(*) from shop_purchases where user_id = person(1)),
  (select count(*) from token_transactions where user_id = person(1)), (select count(*) from module_completions where user_id = person(1)),
  (select count(*) from payments where user_id = person(1) or user_email ~* 'p1@'), (select count(*) from pet_chat_usage where user_id = person(1)),
  (select count(*) from mc_missions where user_id = person(1)), (select count(*) from referrals where referrer_user_id = person(1) or referred_user_id = person(1) or referred_email ~* 'p1@'),
  (select count(*) from (select email from waitlist union all select email from early_access_signups union all select email from pending_enrollments union all select email from pending_purchases) m where email ~* 'p1@')),
  '0,0,0,0,0,0,0,0,0,0,0');
select expect('the site count is kept', (select used::text from pet_chat_days), '500');
select expect('the other student keeps everything', concat_ws(',',
  (select count(*) from users where id = person(2)), (select count(*) from pets), (select count(*) from shop_purchases), (select count(*) from token_transactions),
  (select count(*) from module_completions), (select count(*) from payments), (select count(*) from waitlist), (select count(*) from pending_purchases),
  (select count(*) from referrals where referrer_user_id = person(2))), '1,1,1,1,1,1,1,1,1');
\echo ALL PASSED
