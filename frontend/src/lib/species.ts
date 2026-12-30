// BROskiPet species catalogue.
//
// Images live at /public/pets/{species}/evo{1-5}.webp, made from the
// BROskiPets-LLM-dNFT originals by scripts/optimise_pet_art.py.
//
// `babyMetadataCid` values are real Pinata v3 CIDs (uploaded 2026-05-07,
// group BROski_pets_dNFTs / 2aedcf70-d4bb-4e13-94c9-ef6098d49aca).
// MintPetButton still refuses to mint if a CID starts with "PLACEHOLDER_"
// so any future species added without pinning can't burn user BROski$.

import type { PetStage } from './evolution'

export type SpeciesId =
  | 'apex_dragon'
  | 'blizzard_lizard'
  | 'chaos_cat'
  | 'cyber_fox'
  | 'gigabyte_guinea_pig'
  | 'hyper_beam_bunny'
  | 'hyper_hamster'
  | 'hyperfocus_horse'
  | 'power_pup'
  | 'sonic_spider'

export type SpeciesConfig = {
  id:               SpeciesId
  displayName:      string
  emoji:            string
  /** Baby-stage picture. For an owned pet use petArtUrl(). */
  imageUrl:         string
  /** IPFS CID for the Baby-stage metadata JSON. Replace placeholders after pinata_upload_all.py. */
  babyMetadataCid:  string
  /** XP required to unlock this species in the picker. Omit (or 0) = always available. Tune freely. */
  unlockXp?:        number
}

export const SPECIES: readonly SpeciesConfig[] = [
  { id: 'apex_dragon',         displayName: 'Apex Dragon',         emoji: '🐲', imageUrl: '/pets/apex_dragon/evo1.webp', babyMetadataCid: 'bafkreifmbfuzdcy3rmaqywbymt4y23tfqx3fcu2bgv4n3vtbuj77yqqzte', unlockXp: 3000 },
  { id: 'blizzard_lizard',     displayName: 'Blizzard Lizard',     emoji: '❄️', imageUrl: '/pets/blizzard_lizard/evo1.webp', babyMetadataCid: 'bafkreib4w5w6rnyufxkbywxspb266r74lwbumjdhlnzzp2netkkdkfdft4' },
  { id: 'chaos_cat',           displayName: 'Chaos Cat',           emoji: '🐈', imageUrl: '/pets/chaos_cat/evo1.webp', babyMetadataCid: 'bafkreiayrp3n742qr7p6z74ibtt27meaklik4iyhdhr7rq42vrqknpdndy' },
  { id: 'cyber_fox',           displayName: 'Cyber Fox',           emoji: '🦊', imageUrl: '/pets/cyber_fox/evo1.webp', babyMetadataCid: 'bafkreigyzfipicwnwllxfkll55mbaztfhqehw3os5vmiezksntpxe7iaua', unlockXp: 500  },
  { id: 'gigabyte_guinea_pig', displayName: 'Gigabyte Guinea Pig', emoji: '🐹', imageUrl: '/pets/gigabyte_guinea_pig/evo1.webp', babyMetadataCid: 'bafkreigwuuqfqq2ikfpufms26d5ykwed6fozmr5c44uvx4ok7bcsk7ioy4' },
  { id: 'hyper_beam_bunny',    displayName: 'Hyper Beam Bunny',    emoji: '🐰', imageUrl: '/pets/hyper_beam_bunny/evo1.webp', babyMetadataCid: 'bafkreihanpom3j4kqztxqiqoxpmg54vup4obcgwp5e2rq5tposlvantl4y' },
  { id: 'hyper_hamster',       displayName: 'Hyper Hamster',       emoji: '🐭', imageUrl: '/pets/hyper_hamster/evo1.webp', babyMetadataCid: 'bafkreihh6bswkdwnhgbvf37tqbv3z4wgmftx5n6jcsfz2nldyolbm2lgwe' },
  { id: 'hyperfocus_horse',    displayName: 'Hyperfocus Horse',    emoji: '🐴', imageUrl: '/pets/hyperfocus_horse/evo1.webp', babyMetadataCid: 'bafkreib6pnkjhzzwbrmrefulglijgelhbwt7sbmommdtm2etrdp44v2zay', unlockXp: 1500 },
  { id: 'power_pup',           displayName: 'Power Pup',           emoji: '🐶', imageUrl: '/pets/power_pup/evo1.webp', babyMetadataCid: 'bafkreigh4tin25yi7peyfk5r2lma34wgvrrws5biailihc3nbckdrgypdy' },
  { id: 'sonic_spider',        displayName: 'Sonic Spider',        emoji: '🕷️', imageUrl: '/pets/sonic_spider/evo1.webp', babyMetadataCid: 'bafkreihtyvnywbollf5w47ovsjw7cbgs6scpacajrkrjp2fstydjqmdlna' },
] as const

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary'

export const RARITIES: readonly Rarity[] = ['common', 'uncommon', 'rare', 'legendary']

export const RARITY_LABELS: Record<Rarity, string> = {
  common:    'Common',
  uncommon:  'Uncommon',
  rare:      'Rare',
  legendary: 'Legendary',
}

/** Free first pets: every species with no XP lock. claim_starter_pet() holds the same list. */
export const STARTER_SPECIES = SPECIES.filter((s) => !s.unlockXp)

/** Free pets have a made-up id, so there is nothing useful to show. */
export const isStarterPetId = (petId: string) => petId.startsWith('starter_')

export function isRealCid(cid: string): boolean {
  return !cid.startsWith('PLACEHOLDER_') && cid.length >= 10
}

// Six stages, five pictures: Legend reuses the HyperFocus God art and is set
// apart by its gold glow.
const ART_BY_STAGE: Record<PetStage, number> = {
  baby: 1, learner: 2, builder: 3, shipper: 4, hyperfocus_god: 5, legend: 5,
}

export function petArtUrl(species: SpeciesId, stage: PetStage): string {
  return `/pets/${species}/evo${ART_BY_STAGE[stage]}.webp`
}

export function getSpecies(id: SpeciesId): SpeciesConfig {
  const found = SPECIES.find((s) => s.id === id)
  if (!found) throw new Error(`Unknown species: ${id}`)
  return found
}
