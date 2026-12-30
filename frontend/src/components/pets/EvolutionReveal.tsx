// EvolutionReveal — the "look what your pet became" moment after evolving.
//
// Native <dialog>: showModal() gives us focus trapping, Escape to close and
// the top layer for free. Portalled to <body> so PetCard's 3D tilt transform
// can't affect it.

import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { HVZButton } from '../ui/hvz'
import { STAGE_BY_KEY, type PetStage } from '../../lib/evolution'
import { getSpecies, petArtUrl } from '../../lib/species'
import type { Pet } from './PetCard'

type Props = {
  pet:     Pet
  from:    PetStage
  to:      PetStage
  onClose: () => void
}

export function EvolutionReveal({ pet, from, to, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialogRef.current?.showModal() }, [])

  const before = STAGE_BY_KEY[from]
  const after  = STAGE_BY_KEY[to]
  const species = getSpecies(pet.species_id)

  return createPortal(
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onPointerMove={(e) => e.stopPropagation()}
      aria-labelledby="evolution-reveal-title"
      className="pet-theme-scope m-auto max-h-[calc(100dvh-2rem)] w-[min(420px,calc(100vw-2rem))] overflow-y-auto rounded-pet-chunky border-4 border-pet-ink bg-pet-cream p-6 text-center text-pet-ink backdrop:bg-pet-ink/70"
    >
      <h2 id="evolution-reveal-title" className="text-2xl font-extrabold text-pet-ink">
        {pet.pet_name} evolved!
      </h2>
      <div
        className={`relative mx-auto mt-4 aspect-square w-full max-w-[288px] overflow-hidden rounded-pet-chunky border-4 bg-pet-ink ${
          to === 'legend' ? 'border-pet-gold' : 'border-pet-ink'
        }`}
      >
        <img
          src={petArtUrl(pet.species_id, to)}
          alt={`${pet.pet_name} the ${species.displayName}, now a ${after.label}`}
          className="h-full w-full object-cover"
        />
        {/* The old look sits on top and fades away. With reduced motion it is
            simply gone from the start. */}
        <img
          src={petArtUrl(pet.species_id, from)}
          alt=""
          aria-hidden
          className="pet-evolve-old absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <p className="mt-4 text-lg font-bold text-pet-ink">
        {before.emoji} {before.label} → {after.emoji} {after.label}
      </p>
      <div className="mt-4">
        <HVZButton variant="gold" chunky fullWidth onClick={() => dialogRef.current?.close()}>
          Meet the new {pet.pet_name}
        </HVZButton>
      </div>
    </dialog>,
    document.body,
  )
}
