-- Checks 20261231000000_working_boosters.sql on a throwaway Postgres, never the live one.
-- Run from supabase/ with: psql -v ON_ERROR_STOP=1 -f tests/working_boosters.sql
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
create table public.shop_items (id uuid primary key, name text, description text, metadata jsonb not null default '{}');
create table public.shop_purchases (id uuid primary key default gen_random_uuid(), user_id uuid not null, item_id uuid not null references public.shop_items(id));
create table public.module_completions (user_id uuid, module_id uuid default gen_random_uuid());
\i migrations/20260616000037_evolve_pet_rpc.sql
\i migrations/20260731190000_per_pet_xp.sql

insert into public.shop_items (id, name, metadata) values
  ('33330006-0000-0000-0000-000000000001', 'potion',  '{"consumable":true,"boost":"evolution"}'),
  ('33330006-0000-0000-0000-000000000002', 'happy',   '{"consumable":true,"boost":"happiness"}'),
  ('33330006-0000-0000-0000-000000000003', 'kibble',  '{"consumable":true,"boost":"xp"}'),
  ('33330006-0000-0000-0000-000000000004', 'shard',   '{"consumable":true,"boost":"craft"}'),
  ('33330006-0000-0000-0000-000000000005', 'xp',      '{"consumable":true,"boost":"xp"}'),
  ('33330007-0000-0000-0000-000000000008', 'treat',   '{"consumable":true}'),
  ('33330010-0000-0000-0000-000000000001', 'ball',    '{"consumable":true}'),
  ('33330010-0000-0000-0000-000000000002', 'button',  '{"consumable":true}'),
  ('33330001-0000-0000-0000-000000000004', 'donut',   '{"consumable":true}'),
  ('33330002-0000-0000-0000-000000000002', 'brush',   '{"consumable":true}');
\i migrations/20260801120000_broskipets_care_wave1.sql
\i migrations/20260801130000_broskipets_care_wave2.sql
\i migrations/20261230200000_free_starter_pet.sql
\i migrations/20261231000000_working_boosters.sql
-- Safe to run twice.
\i migrations/20261231000000_working_boosters.sql

insert into auth.users select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 2) n;
insert into public.pets (user_id, pet_id, species_id, pet_name, rarity, is_starter, xp) values
  ('00000000-0000-0000-0000-000000000001', 'a', 'power_pup', 'Mine', 'common', true, 0),
  ('00000000-0000-0000-0000-000000000002', 'b', 'power_pup', 'Theirs', 'common', true, 100);
insert into public.user_xp values ('00000000-0000-0000-0000-000000000001', 100);

create function public.expect(label text, got text, want text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FAIL %: got %, want %', label, got, want; end if;
  raise notice 'ok  %', label;
end $$;
-- Buys the item for student 1, then student `n` uses it on `pet`.
create function public.buy(item text) returns uuid language sql security definer as $$
  insert into public.shop_purchases (user_id, item_id)
  select '00000000-0000-0000-0000-000000000001', id from public.shop_items where name = item returning id $$;
create function public.boost(bought uuid, pet text default 'Mine', n int default 1) returns text language plpgsql as $$
declare r jsonb; pid uuid;
begin
  perform set_config('test.uid', case when n = 0 then '' else '00000000-0000-0000-0000-00000000000' || n end, true);
  select id into pid from pets where pet_name = pet;
  r := use_pet_booster(bought, pid);
  return coalesce(r->>'error', r->>'booster');
end $$;
create function public.care(item text, act text) returns jsonb language plpgsql as $$
begin
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000001', true);
  return use_care_item(buy(item), (select id from pets where pet_name = 'Mine'), act);
end $$;
create view public.mine as select * from public.pets where pet_name = 'Mine';

select expect('signed out',        boost(buy('xp'), 'Mine', 0),   'not_authenticated');
select expect('someone else''s pet', boost(buy('xp'), 'Theirs'),  'not_your_pet');
select expect('someone else''s item', boost(buy('xp'), 'Theirs', 2), 'not_owned');
select expect('food is not a booster', boost(buy('donut')),       'not_a_booster');
select expect('nothing changed yet', (select concat_ws('|', xp, stage, is_quantum, xp_boost_until is null) from mine), '100|baby|f|t');

select expect('potion works',      boost(buy('potion')),          'evolve');
select expect('potion evolved it', (select concat_ws('|', xp, stage, evolution_count) from mine), '500|learner|1');
update pets set xp = 1600 where pet_name = 'Mine';
select buy('potion') as p \gset
select expect('potion waits for the free one', boost(:'p'),       'evolve_free_first');
select expect('and is kept',       (select (used_at is null)::text from shop_purchases where id = :'p'), 'true');
update pets set stage = 'legend', xp = 12000 where pet_name = 'Mine';
select expect('potion on a legend', boost(:'p'),                  'fully_evolved');
update pets set stage = 'baby', xp = 0 where pet_name = 'Mine';
select expect('it can be used later', boost(:'p'),                'evolve');
select expect('only once',         boost(:'p'),                   'already_used');

update pets set xp = 1000 where pet_name = 'Mine';
update user_xp set total_xp = 150;
select expect('normal lesson XP',  (select xp::text from mine),   '1050');
select expect('XP Booster',        boost(buy('xp')),              'double_xp');
update user_xp set total_xp = 200;
select expect('lesson XP doubled', (select xp::text from mine),   '1150');
select expect('student XP is not', (select total_xp::text from user_xp), '200');
select expect('a second adds time', boost(buy('xp')),             'double_xp');
select expect('96 hours',          (select round(extract(epoch from xp_boost_until - now()) / 3600)::text from mine), '96');
select expect('care XP doubled',   care('donut', 'feed')->>'xp_awarded', '4');

update pets set hunger = 10 where pet_name = 'Mine';
select expect('Hyper Kibble',      boost(buy('kibble')),          'care_x5');
select expect('tummy full',        (select drifted_stat(hunger, hunger_updated_at)::text from mine), '100');
select expect('5x and 2x stack',   care('donut', 'feed')->>'xp_awarded', '20');
update pets set xp_boost_until = now() - interval '1 second' where pet_name = 'Mine';
select expect('XP Booster runs out', care('donut', 'feed')->>'xp_awarded', '10');
update user_xp set total_xp = 210;
select expect('kibble leaves lessons alone', (select xp::text from mine), (select (1150 + 4 + 20 + 10 + 10)::text));

select expect('Happiness Max',     boost(buy('happy')),           'party');
select expect('Code Ball now plays', care('ball', 'play')->>'xp_awarded', '15');
select expect('a toy keeps the party going', (select (happiness_updated_at = party_until and party_until > now() + interval '23 hours')::text from mine), 'true');
select expect('happiness held',    (select drifted_stat(happiness, happiness_updated_at)::text from mine), '100');
select expect('all-three bonus is boosted', care('brush', 'care')::text,
  '{"ok": true, "bonus_xp": 50, "new_value": 58, "care_bonus": true, "xp_awarded": 60, "target_stat": "cleanliness"}');

update pets set hunger = 0, cleanliness = 0, party_until = null, happiness = 0, happiness_updated_at = now() where pet_name = 'Mine';
select expect('Legendary Treat',   boost(buy('treat')),           'feast');
select expect('all three full',    (select concat_ws('|', hunger, cleanliness, happiness) from mine), '100|100|100');

select expect('Quantum Shard',     boost(buy('shard')),           'quantum');
select buy('shard') as s \gset
select expect('one per pet',       boost(:'s'),                   'already_quantum');
select expect('spare shard kept',  (select (used_at is null)::text from shop_purchases where id = :'s'), 'true');
select expect('the other pet is untouched', (select concat_ws('|', xp, stage, is_quantum, hunger) from pets where pet_name = 'Theirs'), '100|baby|f|50');
select expect('Deploy Button still does nothing', (select metadata->>'effect_type' from shop_items where name = 'button'), null);

set role anon;
do $$ begin
  perform use_pet_booster(gen_random_uuid(), gen_random_uuid());
  raise exception 'FAIL: signed-out visitors can call it';
exception when insufficient_privilege then raise notice 'ok  signed-out visitors cannot call it'; end $$;
reset role;
\echo ALL PASSED
