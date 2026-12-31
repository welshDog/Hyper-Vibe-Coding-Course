-- Checks 20261231010000_pay_before_signup.sql on a throwaway Postgres, never the live one.
-- Run from supabase/ with: psql -v ON_ERROR_STOP=1 -f tests/pay_before_signup.sql
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text unique, raw_user_meta_data jsonb not null default '{}');
grant usage on schema public to anon, authenticated, service_role;
-- As on Supabase: new functions and tables are open to these roles by default.
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;

-- The live columns and rules that matter here.
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade, email varchar not null unique, full_name varchar not null, avatar_url text,
  broski_tokens int not null default 0 check (broski_tokens >= 0), subscription_tier text, subscription_status text);
create table public.courses (id uuid primary key, title text);
create table public.enrollments (
  id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id), course_id uuid references public.courses(id),
  enrolled_at timestamptz default now(), completed_at timestamptz, progress_percentage numeric default 0, status text not null default 'active',
  unique (user_id, course_id));
create table public.token_transactions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users(id), amount int not null, reason text not null,
  stripe_payment_intent_id text unique, source_id text, created_at timestamptz not null default now());
create table public.referral_codes (user_id uuid, code text);
create table public.referrals (referrer_user_id uuid, referred_user_id uuid, referred_email text, tokens_awarded int, rewarded_at timestamptz, unique (referrer_user_id, referred_email));
create function public.award_tokens(p_user_id uuid, p_amount integer, p_reason text, p_stripe_payment_intent_id text default null, p_source_id text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  insert into token_transactions (user_id, amount, reason, stripe_payment_intent_id, source_id)
  values (p_user_id, p_amount, p_reason, p_stripe_payment_intent_id, p_source_id) on conflict do nothing;
  if not found then return jsonb_build_object('awarded', false); end if;
  update users set broski_tokens = broski_tokens + p_amount where id = p_user_id;
  return jsonb_build_object('awarded', true);
end $$;
create table public.pending_enrollments (email text, course_id uuid);
\i migrations/20260426195500_fix_apply_pending_enrollments.sql
\i migrations/20260503000029_referral_meta_guard.sql
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
insert into public.courses values ('00000000-0000-0000-0000-0000000000c1', 'One'), ('00000000-0000-0000-0000-0000000000c2', 'Two');

create function public.expect(label text, got text, want text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FAIL %: got %, want %', label, got, want; end if;
  raise notice 'ok  %', label;
end $$;
create function public.signup(n int, mail text) returns text language plpgsql as $$
begin
  insert into auth.users (id, email) values (('00000000-0000-0000-0000-00000000000' || n)::uuid, mail);
  return (select concat_ws('|', broski_tokens, coalesce(subscription_tier, '-'), coalesce(subscription_status, '-'),
    (select count(*) from enrollments e where e.user_id = u.id)) from users u where u.email = mail);
end $$;

-- Show the old bug first: a waiting row stops the sign-up.
insert into pending_enrollments values ('old@example.com', '00000000-0000-0000-0000-0000000000c1');
do $$ begin
  perform signup(9, 'old@example.com');
  raise exception 'FAIL: expected the old function to break sign-up';
exception when undefined_column then raise notice 'ok  the old function really did break sign-up'; end $$;

\i migrations/20261231010000_pay_before_signup.sql
-- Safe to run twice.
\i migrations/20261231010000_pay_before_signup.sql

select expect('that sign-up works now', signup(9, 'old@example.com'), '0|-|-|0');
select expect('a normal sign-up', signup(1, 'plain@example.com'), '0|-|-|0');

set role service_role;
insert into pending_purchases (payment_ref, email, price_id, tier, tokens, course_ids, event_id) values
  ('pi_1', 'paid@example.com', 'price_B', 'builder', 800, '{00000000-0000-0000-0000-0000000000c1,00000000-0000-0000-0000-0000000000c2}', 'evt_1'),
  ('pi_2', 'paid@example.com', 'price_S', 'starter', 100, '{00000000-0000-0000-0000-0000000000c1}', 'evt_2'),
  ('pi_3', 'back@example.com', 'price_B', 'builder', 800, '{}', 'evt_3'),
  ('pi_4', 'ended@example.com', 'price_M', null, 800, '{}', 'evt_4'),
  ('pi_5', 'one@example.com', null, null, 0, '{00000000-0000-0000-0000-0000000000c2,00000000-0000-0000-0000-0000000000ff}', 'evt_5'),
  ('pi_6', 'other@example.com', 'price_B', 'builder', 800, '{}', 'evt_6');
update pending_purchases set status = 'refunded' where payment_ref = 'pi_3';
select expect('no account yet, nothing happens', claim_pending_purchases('paid@example.com')::text, '0');
reset role;

select expect('paid first: coins, best plan and courses', signup(2, 'paid@example.com'), '900|builder|active|2');
select expect('and marked as done', (select string_agg(status, ',') from pending_purchases where email = 'paid@example.com'), 'claimed,claimed');
select expect('the webhook can read the prices back',
  (select string_agg(substring(reason from 'Stripe price (price_\w+)'), ',' order by amount) from token_transactions where user_id = '00000000-0000-0000-0000-000000000002'), 'price_S,price_B');
select expect('claiming again gives nothing', claim_pending_purchases('Paid@Example.com')::text, '0');
select expect('refunded first: nothing', signup(3, 'back@example.com'), '0|-|-|0');
select expect('monthly ended first: coins only', signup(4, 'ended@example.com'), '800|-|-|0');
select expect('one course, and a deleted course is skipped', signup(5, 'one@example.com'), '0|-|-|1');
select expect('someone else''s purchase is untouched', (select status from pending_purchases where payment_ref = 'pi_6'), 'waiting');

-- The account appeared while the webhook was working.
insert into pending_purchases (payment_ref, email, price_id, tier, tokens, event_id) values ('pi_7', 'plain@example.com', 'price_S', 'starter', 100, 'evt_7');
select expect('webhook hands it straight over', claim_pending_purchases('plain@example.com')::text, '1');
select expect('and it arrived', (select concat_ws('|', broski_tokens, subscription_tier) from users where email = 'plain@example.com'), '100|starter');

-- If handing over ever breaks, sign-up still works and the purchase is kept.
alter table enrollments rename to enrollments_gone;
do $$ begin
  insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000006', 'other@example.com');
end $$;
alter table enrollments_gone rename to enrollments;
select expect('sign-up survives a fault', (select concat_ws('|', broski_tokens, coalesce(subscription_tier, '-')) from users where email = 'other@example.com'), '0|-');
select expect('purchase is still waiting', (select status from pending_purchases where payment_ref = 'pi_6'), 'waiting');
select expect('and can be handed over later', claim_pending_purchases('other@example.com')::text, '1');

set role authenticated;
do $$ begin
  perform 1 from pending_purchases;
  raise exception 'FAIL: students can read purchases';
exception when insufficient_privilege then raise notice 'ok  students cannot read held purchases'; end $$;
do $$ begin
  perform claim_pending_purchases('other@example.com');
  raise exception 'FAIL: students can claim purchases';
exception when insufficient_privilege then raise notice 'ok  students cannot claim purchases'; end $$;
do $$ begin
  perform apply_pending_enrollments('other@example.com', gen_random_uuid());
  raise exception 'FAIL: students can apply purchases';
exception when insufficient_privilege then raise notice 'ok  students cannot apply purchases'; end $$;
reset role;
\echo ALL PASSED
