-- A free first pet: finish any lesson, pick a pet, name it. No coins, no wallet.
-- Starter pets live in the same table as minted ones, so XP, evolving, care and
-- cosmetics all work. They have no blockchain details, so those may now be empty,
-- for starter pets only.
-- Undo: drop function public.claim_starter_pet(text, text);
begin;

alter table public.pets
  add column is_starter boolean not null default false,
  alter column wallet_address drop not null,
  alter column mint_tx_hash   drop not null,
  alter column ipfs_cid       drop not null,
  alter column chain_id       drop not null,
  add constraint pets_minted_have_chain_details check (
    is_starter or (
      wallet_address is not null and mint_tx_hash is not null
      and ipfs_cid is not null and chain_id is not null
    )
  );

-- One each, even on a double tap.
create unique index pets_one_starter_each on public.pets (user_id) where is_starter;

create function public.claim_starter_pet(p_species_id text, p_pet_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_name   text := btrim(coalesce(p_pet_name, ''), E' \t\r\n');
  v_id     uuid;
begin
  if v_caller is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;
  if char_length(v_name) not between 1 and 32 then
    return jsonb_build_object('ok', false, 'error', 'bad_name');
  end if;
  -- The species with no XP lock. Keep in step with STARTER_SPECIES in species.ts.
  if p_species_id is null or p_species_id not in (
    'blizzard_lizard', 'chaos_cat', 'gigabyte_guinea_pig', 'hyper_beam_bunny',
    'hyper_hamster', 'power_pup', 'sonic_spider'
  ) then
    return jsonb_build_object('ok', false, 'error', 'bad_species');
  end if;
  if exists (select 1 from public.pets where user_id = v_caller) then
    return jsonb_build_object('ok', false, 'error', 'already_have_pet');
  end if;
  if not exists (select 1 from public.module_completions where user_id = v_caller) then
    return jsonb_build_object('ok', false, 'error', 'no_lesson_yet');
  end if;

  -- The pet starts with the XP earned so far, so the lesson that won it counts.
  insert into public.pets (user_id, is_starter, pet_id, species_id, pet_name, rarity, xp)
  values (
    v_caller, true, 'starter_' || gen_random_uuid(), p_species_id, v_name, 'common',
    coalesce((select greatest(total_xp, 0) from public.user_xp where user_id = v_caller), 0)
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'error', 'already_have_pet');
end;
$$;

revoke execute on function public.claim_starter_pet(text, text) from public, anon;
grant  execute on function public.claim_starter_pet(text, text) to authenticated;

commit;
