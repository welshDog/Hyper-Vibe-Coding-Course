// Pet Boosters: what each one does, in the words students see. The effects
// themselves live in use_pet_booster() in the database (migration 20261231000000).
import type { Pet } from '../components/pets/PetCard'

export type Booster = 'evolve' | 'party' | 'care_x5' | 'quantum' | 'double_xp' | 'feast'

export const BOOSTERS: Record<Booster, { emoji: string; does: string; done: (name: string) => string }> = {
  evolve:    { emoji: '🧬', does: 'Evolve to the next form now',            done: (n) => `${n} evolved!` },
  party:     { emoji: '🎉', does: 'Full happiness for 24 hours',            done: (n) => `Party time! ${n} is at full happiness for 24 hours.` },
  care_x5:   { emoji: '🍖', does: 'Full tummy, and 5× care XP for 24 hours', done: (n) => `${n} is full! Pet care pays 5× XP for 24 hours.` },
  quantum:   { emoji: '🔷', does: 'A rainbow Quantum glow, forever',        done: (n) => `${n} is glowing! The Quantum look is yours to keep.` },
  double_xp: { emoji: '⚡', does: 'Double XP for 48 hours',                 done: (n) => `Double XP is on! Lessons feed ${n} twice as much for 48 hours.` },
  feast:     { emoji: '🌟', does: 'Fill all three bars',                    done: (n) => `${n} loved it! All three bars are full.` },
}

export const isBooster = (value: unknown): value is Booster => typeof value === 'string' && value in BOOSTERS

const running = (until: string | null | undefined, now: number) => Boolean(until) && new Date(until!).getTime() > now

export const isPartying = (pet: Pet, now = Date.now()) => running(pet.party_until, now)

/** "47h left", or minutes in the last hour. */
export function timeLeft(until: string, now: number): string {
  const minutes = Math.max(1, Math.ceil((new Date(until).getTime() - now) / 60_000))
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h left` : `${minutes}m left`
}

export function activeBoosts(pet: Pet, now: number): { label: string; until: string }[] {
  return [
    { label: '⚡ Double XP', until: pet.xp_boost_until },
    { label: '🍖 5× care XP', until: pet.care_boost_until },
    { label: '🎉 Party mode', until: pet.party_until },
  ].filter((b): b is { label: string; until: string } => running(b.until, now))
}
