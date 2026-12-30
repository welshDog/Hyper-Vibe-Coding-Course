-- Makes the Pet Boosters do what they are sold for. Before this they took coins and had no effect.
-- Design: docs/superpowers/specs/2026-12-31-working-boosters-design.md
-- Apply before the page that uses it. The old page keeps working after this.

begin;

alter table public.pets
  add column if not exists xp_boost_until   timestamptz,
  add column if not exists care_boost_until timestamptz,
  add column if not exists party_until      timestamptz,
  add column if not exists is_quantum       boolean not null default false;

-- What each item does. `booster` is what use_pet_booster() reads.
update public.shop_items s
set metadata = s.metadata || jsonb_build_object('effect_type', 'boost', 'booster', v.booster),
    description = v.description
from (values
  ('33330006-0000-0000-0000-000000000001'::uuid, 'evolve',    'Evolves your BROskiPet to its next form straight away. One-time use. 🧬'),
  ('33330006-0000-0000-0000-000000000002'::uuid, 'party',     'Party mode! Your pet stays at full happiness for 24 hours. 😄'),
  ('33330006-0000-0000-0000-000000000003'::uuid, 'care_x5',   'Fills your pet up, and pet care pays 5× XP for 24 hours. 🍖'),
  ('33330006-0000-0000-0000-000000000004'::uuid, 'quantum',   'Gives one pet a rainbow Quantum glow, forever. 🔷'),
  ('33330006-0000-0000-0000-000000000005'::uuid, 'double_xp', 'Your pet earns double XP from lessons and care for 48 hours. 📈'),
  ('33330007-0000-0000-0000-000000000008'::uuid, 'feast',     'Fills hunger, cleanliness and happiness right to the top. 🌟')
) as v(id, booster, description)
where s.id = v.id;

-- Three toys that had no effect. The Deploy Button is meant to do nothing.
update public.shop_items s
set metadata = s.metadata || jsonb_build_object('effect_type', 'play', 'target_stat', 'happiness', 'effect_value', v.val)
from (values
  ('33330010-0000-0000-0000-000000000003'::uuid, 8),  -- Laser Pointer
  ('33330010-0000-0000-0000-000000000001'::uuid, 14), -- Code Ball
  ('33330010-0000-0000-0000-000000000004'::uuid, 14)  -- Webhook Whistle
) as v(id, val)
where s.id = v.id;

-- Lesson XP reaches pets here. Only the pet's XP is doubled, never the student's.
create or replace function public.fan_out_pet_xp()
returns trigger
language plpgsql security definer set search_path to 'public'
as $$
declare
  v_delta integer := new.total_xp - coalesce(old.total_xp, 0);
begin
  if v_delta > 0 then
    update pets
    set xp = xp + v_delta * case when xp_boost_until > now() then 2 else 1 end
    where user_id = new.user_id;
  end if;
  return new;
end;
$$;

create or replace function public.use_pet_booster(p_purchase_id uuid, p_pet_id uuid)
returns jsonb
language plpgsql security definer set search_path to 'public'
as $$
declare
  v_caller  uuid := auth.uid();
  v_pet     pets%rowtype;
  v_used    timestamptz;
  v_booster text;
  v_xp      integer;
begin
  if v_caller is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  -- Locked, so two boosters used at once can't overwrite each other.
  select * into v_pet from pets where id = p_pet_id and user_id = v_caller for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_your_pet');
  end if;

  select p.used_at, i.metadata ->> 'booster' into v_used, v_booster
  from shop_purchases p join shop_items i on i.id = p.item_id
  where p.id = p_purchase_id and p.user_id = v_caller
  for update of p;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_owned');
  end if;
  if v_used is not null then
    return jsonb_build_object('ok', false, 'error', 'already_used');
  end if;
  if v_booster is null or v_booster not in ('evolve', 'party', 'care_x5', 'quantum', 'double_xp', 'feast') then
    return jsonb_build_object('ok', false, 'error', 'not_a_booster');
  end if;

  -- Never use up an item that would be wasted.
  if v_booster = 'quantum' and v_pet.is_quantum then
    return jsonb_build_object('ok', false, 'error', 'already_quantum');
  end if;
  if v_booster = 'evolve' then
    if v_pet.stage = 'legend' then
      return jsonb_build_object('ok', false, 'error', 'fully_evolved');
    end if;
    if stage_rank(xp_to_stage(v_pet.xp)) > stage_rank(v_pet.stage) then
      return jsonb_build_object('ok', false, 'error', 'evolve_free_first');
    end if;
    -- Where the next stage starts. Same numbers as xp_to_stage().
    v_xp := case v_pet.stage
      when 'baby' then 500 when 'learner' then 1500 when 'builder' then 3000
      when 'shipper' then 5000 else 10000 end;
  end if;

  update shop_purchases set used_at = now(), used_on_pet_id = p_pet_id where id = p_purchase_id;

  update pets set
    xp               = case when v_booster = 'evolve' then greatest(xp, v_xp) else xp end,
    stage            = case when v_booster = 'evolve' then xp_to_stage(greatest(xp, v_xp)) else stage end,
    evolution_count  = evolution_count + case when v_booster = 'evolve' then 1 else 0 end,
    last_evolved_at  = case when v_booster = 'evolve' then now() else last_evolved_at end,
    is_quantum       = is_quantum or v_booster = 'quantum',
    -- A second one adds time to the first.
    xp_boost_until   = case when v_booster = 'double_xp' then greatest(xp_boost_until, now()) + interval '48 hours' else xp_boost_until end,
    care_boost_until = case when v_booster = 'care_x5' then greatest(care_boost_until, now()) + interval '24 hours' else care_boost_until end,
    party_until      = case when v_booster = 'party' then greatest(party_until, now()) + interval '24 hours' else party_until end,
    hunger           = case when v_booster in ('care_x5', 'feast') then 100 else hunger end,
    hunger_updated_at = case when v_booster in ('care_x5', 'feast') then now() else hunger_updated_at end,
    cleanliness      = case when v_booster = 'feast' then 100 else cleanliness end,
    cleanliness_updated_at = case when v_booster = 'feast' then now() else cleanliness_updated_at end,
    happiness        = case when v_booster in ('party', 'feast') then 100 else happiness end,
    -- Happiness only starts to drop from this time, so a party's end holds it at 100 until then.
    happiness_updated_at = case
      when v_booster = 'party' then greatest(party_until, now()) + interval '24 hours'
      when v_booster = 'feast' then greatest(party_until, now())
      else happiness_updated_at end
  where id = p_pet_id
  returning * into v_pet;

  return jsonb_build_object('ok', true, 'booster', v_booster, 'stage', v_pet.stage);
end;
$$;

revoke execute on function public.use_pet_booster(uuid, uuid) from public, anon;
grant execute on function public.use_pet_booster(uuid, uuid) to authenticated;

-- As before, plus: XP is multiplied while boosters run, and a toy can't cut a party short.
create or replace function public.use_care_item(p_purchase_id uuid, p_pet_id uuid, p_action text)
returns jsonb
language plpgsql security definer set search_path to 'public'
as $$
declare
  v_caller        uuid := auth.uid();
  v_purchase      shop_purchases%rowtype;
  v_item          shop_items%rowtype;
  v_pet           pets%rowtype;
  v_effect_type   text;
  v_target_stat   text;
  v_effect_value  integer;
  v_current       integer;
  v_new_value     integer;
  v_mult          integer;
  v_xp            integer;
  v_bonus_xp      integer := 0;
  v_rows          integer;
begin
  if v_caller is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;
  if p_action not in ('feed', 'care', 'play') then
    return jsonb_build_object('ok', false, 'error', 'invalid_action');
  end if;

  select * into v_purchase from shop_purchases where id = p_purchase_id and user_id = v_caller;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_owned');
  end if;
  if v_purchase.used_at is not null then
    return jsonb_build_object('ok', false, 'error', 'already_used');
  end if;

  select * into v_pet from pets where id = p_pet_id and user_id = v_caller;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_your_pet');
  end if;

  select * into v_item from shop_items where id = v_purchase.item_id;
  v_effect_type  := v_item.metadata ->> 'effect_type';
  v_target_stat  := v_item.metadata ->> 'target_stat';
  v_effect_value := coalesce((v_item.metadata ->> 'effect_value')::integer, 0);

  if v_effect_type is distinct from p_action then
    return jsonb_build_object('ok', false, 'error', 'wrong_effect_type');
  end if;
  if v_target_stat not in ('hunger', 'cleanliness', 'happiness') then
    return jsonb_build_object('ok', false, 'error', 'unsupported_stat');
  end if;

  v_current := case v_target_stat
    when 'hunger' then drifted_stat(v_pet.hunger, v_pet.hunger_updated_at)
    when 'cleanliness' then drifted_stat(v_pet.cleanliness, v_pet.cleanliness_updated_at)
    else drifted_stat(v_pet.happiness, v_pet.happiness_updated_at) end;
  v_new_value := least(100, v_current + v_effect_value);

  v_mult := case when v_pet.care_boost_until > now() then 5 else 1 end
          * case when v_pet.xp_boost_until > now() then 2 else 1 end;
  v_xp := v_mult * case when v_target_stat = 'happiness' then 3 else 2 end;

  -- The update is the guard: of two calls at once, only one finds used_at still empty.
  update shop_purchases
    set used_at = now(), used_on_pet_id = p_pet_id
    where id = p_purchase_id and used_at is null;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('ok', false, 'error', 'already_used');
  end if;

  if v_target_stat = 'hunger' then
    update pets set hunger = v_new_value, hunger_updated_at = now(), xp = xp + v_xp, last_feed_at = now()
    where id = p_pet_id;
  elsif v_target_stat = 'cleanliness' then
    update pets set cleanliness = v_new_value, cleanliness_updated_at = now(), xp = xp + v_xp, last_clean_at = now()
    where id = p_pet_id;
  else
    update pets set happiness = v_new_value, happiness_updated_at = greatest(party_until, now()), xp = xp + v_xp, last_play_at = now()
    where id = p_pet_id;
  end if;

  select * into v_pet from pets where id = p_pet_id;
  if v_pet.last_feed_at::date = current_date
     and v_pet.last_clean_at::date = current_date
     and v_pet.last_play_at::date = current_date
     and v_pet.last_care_bonus_date is distinct from current_date then
    v_bonus_xp := 10 * v_mult;
    update pets set xp = xp + v_bonus_xp, last_care_bonus_date = current_date where id = p_pet_id;
  end if;

  return jsonb_build_object(
    'ok',          true,
    'target_stat', v_target_stat,
    'new_value',   v_new_value,
    'xp_awarded',  v_xp + v_bonus_xp,
    'care_bonus',  v_bonus_xp > 0,
    'bonus_xp',    v_bonus_xp
  );
end;
$$;

commit;
