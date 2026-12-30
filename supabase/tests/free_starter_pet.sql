-- Checks 20261230200000_free_starter_pet.sql on a throwaway Postgres, never the live one.
-- Run from supabase/ with: psql -v ON_ERROR_STOP=1 -f tests/free_starter_pet.sql
create role anon; create role authenticated; create role service_role;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
-- As on Supabase: new functions and tables are open to both roles by default.
alter default privileges in schema public grant execute on functions to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;

\i migrations/20260508120000_broskipets_persistence.sql
alter table public.pets add column if not exists cosmetics jsonb not null default '{}';
create table public.user_xp (user_id uuid primary key, total_xp int not null default 0);
create table public.module_completions (user_id uuid, module_id uuid default gen_random_uuid());
\i migrations/20260616000037_evolve_pet_rpc.sql
\i migrations/20260731190000_per_pet_xp.sql

insert into auth.users select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 4) n;
insert into public.pets (user_id, wallet_address, pet_id, species_id, pet_name, rarity, mint_tx_hash, ipfs_cid, chain_id)
values ('00000000-0000-0000-0000-000000000003', '0xw', 'broski_1', 'power_pup', 'Minted', 'rare', '0xt', 'cid', 84532);

\i migrations/20261230200000_free_starter_pet.sql

insert into public.module_completions (user_id) values
  ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000003'), ('00000000-0000-0000-0000-000000000004');
insert into public.user_xp values ('00000000-0000-0000-0000-000000000001', 30);

create function public.expect(label text, got text, want text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FAIL %: got %, want %', label, got, want; end if;
  raise notice 'ok  %', label;
end $$;
create function public.claim_as(n int, species text, name text) returns text language plpgsql as $$
declare r jsonb;
begin
  perform set_config('test.uid', case when n = 0 then '' else '00000000-0000-0000-0000-00000000000' || n end, true);
  r := public.claim_starter_pet(species, name);
  return coalesce(r->>'error', 'ok');
end $$;

set role authenticated;
select expect('signed out',      claim_as(0, 'power_pup', 'A'),              'not_authenticated');
select expect('no lesson yet',   claim_as(2, 'power_pup', 'A'),              'no_lesson_yet');
select expect('locked species',  claim_as(1, 'apex_dragon', 'A'),            'bad_species');
select expect('made-up species', claim_as(1, 'unicorn', 'A'),                'bad_species');
select expect('no species',      claim_as(1, null, 'A'),                     'bad_species');
select expect('blank name',      claim_as(1, 'power_pup', E' \n '),          'bad_name');
select expect('no name',         claim_as(1, 'power_pup', null),             'bad_name');
select expect('33 letters',      claim_as(1, 'power_pup', repeat('x', 33)),  'bad_name');
select expect('owns a minted pet', claim_as(3, 'power_pup', 'A'),            'already_have_pet');
select expect('first claim',     claim_as(1, 'power_pup', '  Sparkle '),     'ok');
select expect('second claim',    claim_as(1, 'chaos_cat', 'B'),              'already_have_pet');
select expect('no XP row yet',   claim_as(4, 'chaos_cat', 'Zed'),            'ok');
reset role;

select expect('saved as', (select concat_ws('|', pet_name, species_id, rarity, stage, xp, is_starter, mint_tx_hash is null, pet_id like 'starter\_%')
  from pets where user_id = '00000000-0000-0000-0000-000000000001'), 'Sparkle|power_pup|common|baby|30|t|t|t');
select expect('minted pet unchanged', (select concat_ws('|', pet_name, pet_id, is_starter, mint_tx_hash) from pets where pet_id = 'broski_1'), 'Minted|broski_1|f|0xt');

update user_xp set total_xp = 530 where user_id = '00000000-0000-0000-0000-000000000001';
select expect('lessons feed it', (select xp::text from pets where pet_name = 'Sparkle'), '530');
select set_config('test.uid', '00000000-0000-0000-0000-000000000001', false);
select expect('it evolves', (select evolve_pet(id)->>'stage' from pets where pet_name = 'Sparkle'), 'learner');

do $$ begin
  insert into pets (user_id, pet_id, species_id, pet_name, rarity) values ('00000000-0000-0000-0000-000000000002', 'x', 'power_pup', 'X', 'common');
  raise exception 'FAIL: a minted pet was saved without blockchain details';
exception when check_violation then raise notice 'ok  minted pets still need blockchain details'; end $$;
do $$ begin
  insert into pets (user_id, pet_id, species_id, pet_name, rarity, is_starter) values ('00000000-0000-0000-0000-000000000001', 'y', 'power_pup', 'Y', 'common', true);
  raise exception 'FAIL: two starters';
exception when unique_violation then raise notice 'ok  one starter each, even past the function'; end $$;
set role authenticated;
do $$ begin
  insert into pets (user_id, pet_id, species_id, pet_name, rarity, is_starter) values ('00000000-0000-0000-0000-000000000002', 'z', 'power_pup', 'Z', 'legendary', true);
  raise exception 'FAIL: a student wrote to pets directly';
exception when insufficient_privilege then raise notice 'ok  students cannot add pets directly'; end $$;
reset role; set role anon;
do $$ begin
  perform claim_starter_pet('power_pup', 'A');
  raise exception 'FAIL: signed-out visitors can call it';
exception when insufficient_privilege then raise notice 'ok  signed-out visitors cannot call it'; end $$;
reset role;
\echo ALL PASSED
