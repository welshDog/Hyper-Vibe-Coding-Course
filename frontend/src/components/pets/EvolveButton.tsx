// EvolveButton — rendered inside PetCard when the pet's XP has unlocked
// a stage the pet hasn't reached yet. Returns null when the pet is current.
//
// Calls the evolve_pet RPC (SECURITY DEFINER, authenticated-only).
// On success it shows the before/after reveal and calls onEvolved() so the
// parent can refetch. The refetch makes the pet "current", so the reveal is
// kept in state here and outlives the button.

import { useState } from 'react'
import { HVZButton } from '../ui/hvz'
import { supabase } from '../../lib/supabase'
import { pendingStage, type PetStage } from '../../lib/evolution'
import { EvolutionReveal } from './EvolutionReveal'
import type { Pet } from './PetCard'

type Props = {
  pet:       Pet
  onEvolved: () => void
}

export function EvolveButton({ pet, onEvolved }: Props) {
  const [busy,   setBusy]   = useState(false)
  const [failed, setFailed] = useState(false)
  const [reveal, setReveal] = useState<{ from: PetStage; to: PetStage } | null>(null)

  const target = pendingStage(pet.stage, pet.xp ?? 0)

  const handleEvolve = async () => {
    if (!target) return
    setBusy(true)
    setFailed(false)
    const { data, error } = await supabase.rpc('evolve_pet', { p_pet_id: pet.id })
    const result = data as { ok?: boolean; error?: string } | null
    setBusy(false)
    if (error || !result?.ok) {
      console.error('[evolve_pet] failed:', result?.error ?? error?.message)
      setFailed(true)
      return
    }
    setReveal({ from: pet.stage, to: target.key })
    onEvolved()
  }

  return (
    <>
      {target && (
        <div className="flex w-full max-w-sm flex-col gap-2 text-center">
          <p className="text-base font-bold text-pet-ink">
            ✨ {pet.pet_name} is ready to evolve!
          </p>
          <HVZButton variant="gold" size="lg" chunky disabled={busy} fullWidth onClick={handleEvolve}>
            {busy ? 'Evolving…' : `Evolve into ${target.label} ${target.emoji}`}
          </HVZButton>
          {failed && (
            <p role="status" className="text-sm text-red-700">
              Evolving didn't work this time. Nothing was lost, so give it another go.
            </p>
          )}
        </div>
      )}
      {reveal && <EvolutionReveal pet={pet} {...reveal} onClose={() => setReveal(null)} />}
    </>
  )
}
