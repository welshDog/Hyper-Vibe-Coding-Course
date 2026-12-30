# Free starter pet: design

Status: approved by Lyndz and built on 30 Dec 2026. The live database change needs its own yes.

## Why
On 30 Dec 2026 the live database had 4 accounts. The 3 that are not Lyndz's own no pets, and
none has the 100 BROski$ a pet costs. Two of them have finished a lesson. After the coins
comes a crypto wallet. So a beginner cannot get the thing the Pets page is about.

**Goal:** finish your first lesson, pick a pet, name it, and it is yours. No coins, no wallet.

**Not in this version:** turning a starter pet into a blockchain pet, free pets beyond the
first, new art, any change to the paid mint.

**It has failed if:** a beginner still meets the words wallet, mint or BaseScan on the way to
their first pet.

## What a student sees
1. **Lesson finish panel** (`LessonFinish.tsx`): when they have no pet, under the reward:
   "You've earned a free pet! Hatch it" linking to `/pets`. "Start lesson 2" stays the main button.
2. **Pets page, no pet, a lesson done:** "Hatch your free pet": pick 1 of 7, name it, press Hatch.
   The big pet card then appears.
3. **Pets page, no pet, no lesson done:** "Finish your first lesson to hatch a free pet", with a
   button to the lesson.
4. The paid mint moves into its "Mint a pet" bar for everyone.
5. **Starter pet card:** same as any pet, but no BaseScan link and no pet id.

## Approaches
- **A. Same `pets` table, blockchain details optional (picked).** XP, evolving, care, cosmetics
  and chat already work from this table, so a starter pet gets them all. Costs one migration.
- **B. The site mints it for them.** Needs us to hold wallets and pay for each mint. Slower,
  riskier, and more to look after.
- **C. Give new students 100 coins.** Tiny change, but they still hit the wallet.

## Database (one migration)
- `pets.is_starter boolean not null default false`.
- `wallet_address`, `mint_tx_hash`, `ipfs_cid`, `chain_id` may be empty, with a check that only
  starter pets can leave them empty.
- Unique index on `user_id` where `is_starter`: one starter each, even on a double tap.
- `claim_starter_pet(p_species_id text, p_pet_name text)`, SECURITY DEFINER, fixed search_path,
  EXECUTE for `authenticated` only (revoke from PUBLIC and anon). It uses `auth.uid()` and checks:
  - at least one row in `module_completions` for the caller
  - the caller owns no pet
  - species is one of the 7 with no XP lock: blizzard_lizard, chaos_cat, gigabyte_guinea_pig,
    hyper_beam_bunny, hyper_hamster, power_pup, sonic_spider
  - trimmed name is 1 to 32 characters
- The function sets everything else itself: rarity `common`, stage `baby`, `pet_id` as
  `starter_` plus a random id (never `broski_N`, which belongs to the blockchain contract), and
  `xp` as the student's XP so far, so the lesson that earned the pet counts.
- `pets` keeps having no INSERT policy, so this function and the mint are the only ways in.

## Site
- New `StarterPetPanel` reusing `SpeciesPicker`, plus a small `useStarterPet` hook.
- `PetCard`, `Pets.tsx`, `PetSquadRow`: cope with empty blockchain details.
- Plain messages for each refusal (no lesson yet, already have a pet, name too long).
- Check before building: `pet-mentor-chat` and `pets_by_discord` with a starter pet.

## Tests
- Database, inside a transaction that is rolled back: works after a lesson; refused with no
  lesson, a second time, with a locked species, with a bad name, and signed out.
- Browser: hatch from start to finish, the no-lesson view, no BaseScan link, the lesson panel
  link, and existing minted pets unchanged.

## Going live
1. PR reviewed and tested.
2. Backup, then the migration on the live database, on Lyndz's separate yes, and read it back.
3. Lyndz merges the PR. This order means the Hatch button never appears before it can work.
4. Undo: revert the PR and drop the function. The table changes are harmless to leave.

## How we'll know it worked
Look-only counts two weeks after real students arrive: how many who finished a lesson have a
pet, and how many of those finished another lesson on a later day.

## Calls I made (change any of them)
- Any finished lesson counts, not only lesson 1, so students already part-way get one too.
- Starter pets are always Common, so paid pets keep the luck of the draw.
- Anyone who already owns a pet does not get a starter.
