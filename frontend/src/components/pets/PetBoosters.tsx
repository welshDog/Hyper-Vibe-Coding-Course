// Power-ups for the pet in the big card: what is running now, and the
// boosters the student owns. Shows nothing when there is neither.
import { useEffect, useState } from 'react'
import { HVZButton, HVZCard, HVZTag } from '../ui/hvz'
import { supabase } from '../../lib/supabase'
import { activeBoosts, BOOSTERS, timeLeft } from '../../lib/boosters'
import type { PetStage } from '../../lib/evolution'
import { useCareInventory, type BoostItem } from '../../hooks/useCareInventory'
import { EvolutionReveal } from './EvolutionReveal'
import type { Pet } from './PetCard'

function problem(code: string | undefined, name: string): string {
  switch (code) {
    case 'evolve_free_first': return `${name} can already evolve for free! Press the gold button first, then use your potion.`
    case 'fully_evolved':     return `${name} is already a Legend, so there's nothing left to evolve into. You still have your potion.`
    case 'already_quantum':   return `${name} already has the Quantum glow. Save this one for another pet.`
    case 'already_used':      return 'That one has already been used.'
    case 'not_authenticated': return 'Please sign in again.'
    default:                  return "That didn't work, so give it another go. You can check here if you still have it."
  }
}

type Props = { pet: Pet; onUsed: () => void }

export function PetBoosters({ pet, onUsed }: Props) {
  const { boostItems, refetch } = useCareInventory()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [reveal, setReveal] = useState<{ from: PetStage; to: PetStage } | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const running = activeBoosts(pet, now)

  // One row for each kind, however many are owned.
  const groups = [...new Set(boostItems.map((i) => i.booster))].map((booster) => {
    const items = boostItems.filter((i) => i.booster === booster)
    return { item: items[0], count: items.length }
  })

  const use = async (item: BoostItem) => {
    setBusy(true)
    setMessage(null)
    const { data, error } = await supabase.rpc('use_pet_booster', { p_purchase_id: item.purchaseId, p_pet_id: pet.id })
    const result = data as { ok?: boolean; error?: string; stage?: PetStage } | null
    if (error || !result?.ok) {
      if (error) console.error('[use_pet_booster] failed:', error.message)
      setMessage({ ok: false, text: problem(result?.error, pet.pet_name) })
    } else {
      setMessage({ ok: true, text: BOOSTERS[item.booster].done(pet.pet_name) })
      if (item.booster === 'evolve' && result.stage) setReveal({ from: pet.stage, to: result.stage })
      onUsed()
    }
    await refetch()
    setBusy(false)
  }

  const empty = running.length === 0 && groups.length === 0 && !message
  return (
    <>
      {!empty && (
        <section data-testid="pet-boosters" aria-labelledby="pet-boosters-title">
          <HVZCard variant="chunky">
            <header className="mb-4 flex flex-wrap items-center gap-3">
              <h2 id="pet-boosters-title" className="text-sm font-bold uppercase tracking-wider text-pet-wood-dark">
                Power-ups
              </h2>
              {running.map((b) => (
                <HVZTag key={b.label} variant="chunky" color="gold">
                  {b.label} · {timeLeft(b.until, now)}
                </HVZTag>
              ))}
            </header>

            <p
              role="status"
              className={
                !message ? 'sr-only'
                : message.ok ? 'mb-3 rounded-hfz-sm border-2 border-pet-slime-dark/50 bg-pet-slime/10 px-3 py-2 text-base font-bold text-pet-ink'
                : 'mb-3 rounded-hfz-sm border border-red-500/40 bg-red-500/10 px-3 py-2 text-base text-red-700'
              }
            >
              {message?.text}
            </p>

            {groups.length > 0 && (
              <ul className="grid list-none grid-cols-1 gap-3 p-0 lg:grid-cols-2">
                {groups.map(({ item, count }) => (
                  <li key={item.booster} className="flex items-center gap-3 rounded-hfz-md border-2 border-pet-ink/15 bg-pet-lilac/10 p-3">
                    <span aria-hidden className="text-2xl">{BOOSTERS[item.booster].emoji}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-bold text-pet-ink">{item.name}{count > 1 ? ` ×${count}` : ''}</p>
                      <p className="text-sm text-pet-ink-soft">{BOOSTERS[item.booster].does}</p>
                    </div>
                    <HVZButton
                      variant="primary"
                      size="sm"
                      chunky
                      disabled={busy}
                      aria-label={`Use ${item.name} on ${pet.pet_name}`}
                      onClick={() => { void use(item) }}
                    >
                      Use
                    </HVZButton>
                  </li>
                ))}
              </ul>
            )}
          </HVZCard>
        </section>
      )}
      {reveal && <EvolutionReveal pet={pet} {...reveal} onClose={() => setReveal(null)} />}
    </>
  )
}
