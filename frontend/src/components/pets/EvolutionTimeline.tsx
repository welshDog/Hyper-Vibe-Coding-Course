// EvolutionTimeline — Section 4 of /pets.
//
// Shows all six evolution stages with the species' real art, and where the pet
// sits. "You are here" is the pet's saved stage, the same one its card shows.
// Stages its XP has earned but it hasn't evolved into yet say "Ready!".

import { HVZCard, HVZTag } from '../ui/hvz'
import {
  EVOLUTION_STAGES,
  stageForXp,
  type PetStage,
} from '../../lib/evolution'
import { petArtUrl, type SpeciesId } from '../../lib/species'

type Props = {
  xp: number
  /** The pet's saved stage. */
  stage: PetStage
  /** Show this species' art. Omit to show the stage emojis. */
  speciesId?: SpeciesId
  /** Pet's display name, used in the "{petName} XP" header. Omit for the
      generic educational preview (no specific pet spotlighted yet). */
  petName?: string
  /** Off when the section around it already has the title. */
  showTitle?: boolean
}

export function EvolutionTimeline({ xp, stage, speciesId, petName, showTitle = true }: Props) {
  const currentIdx = EVOLUTION_STAGES.findIndex((s) => s.key === stage)
  const earnedIdx = EVOLUTION_STAGES.findIndex((s) => s.key === stageForXp(xp))
  const isReady = earnedIdx > currentIdx
  const nextStage = EVOLUTION_STAGES[currentIdx + 1]
  const atMax = !nextStage

  return (
    <HVZCard variant="chunky">
      <header className="flex items-baseline justify-between gap-3 mb-4">
        {showTitle && (
          <h3 className="text-sm font-bold uppercase tracking-wider text-pet-wood-dark">
            Evolution path
          </h3>
        )}
        <p className="text-[11px] text-pet-ink-soft">
          {petName ? `${petName} XP` : 'Pet XP'}:{' '}
          <span className="font-mono text-pet-ink">
            {xp.toLocaleString()}
          </span>
        </p>
      </header>

      {/*
        Asymmetric grid:
          mobile: 2 cols, sm: 3 cols (no col-span — current stays normal width)
          lg: 7 cols total (5 stages × 1 col + current × 2 cols) so current has visual weight
      */}
      <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 sm:gap-3">
        {EVOLUTION_STAGES.map((s, i) => {
          const reached = i <= currentIdx
          const isCurrent = i === currentIdx
          const ready = !reached && i <= earnedIdx
          const isLegend = s.key === 'legend' && reached

          return (
            <li
              key={s.key}
              className={isCurrent ? 'lg:col-span-2' : undefined}
            >
              <div
                aria-current={isCurrent ? 'step' : undefined}
                className={[
                  'flex flex-col items-center text-center gap-1.5 rounded-hfz-md border-2 p-3 h-full transition-colors duration-300 motion-safe:animate-fade-in-up',
                  isCurrent
                    ? 'border-pet-gold-dark bg-pet-gold/20 shadow-pet-outline motion-safe:animate-border-pulse'
                    : isLegend
                    ? 'border-pet-gold-dark/50 bg-pet-gold/10'
                    : reached
                    ? 'border-pet-slime-dark/50 bg-pet-slime/10'
                    : ready
                    ? 'border-pet-gold-dark/50 bg-pet-gold/10'
                    : 'border-pet-ink/15 bg-pet-lilac/20',
                ].join(' ')}
                style={{ animationDelay: `${i * 50}ms` }}
              >
                {speciesId ? (
                  <img
                    src={petArtUrl(speciesId, s.key)}
                    alt=""
                    loading="lazy"
                    className={`aspect-square rounded-hfz-sm object-cover ${isCurrent ? 'w-28' : 'w-20'} ${
                      reached || ready ? '' : 'opacity-60 grayscale'
                    }`}
                  />
                ) : (
                  <span className={`leading-none ${isCurrent ? 'text-3xl lg:text-4xl' : 'text-2xl'}`} aria-hidden>
                    {s.emoji}
                  </span>
                )}
                <p className={`font-bold text-pet-ink ${isCurrent ? 'text-sm' : 'text-xs'}`}>
                  {speciesId && <span aria-hidden>{s.emoji} </span>}
                  {s.label}
                </p>
                {/* The current tile's own threshold (e.g. Baby's "0 XP") reads
                    as "your progress is 0" once you're already past it and
                    sitting on real XP toward the *next* stage — that number
                    belongs on the bridge/progress bar below, not here. Every
                    other tile still shows its unlock requirement. */}
                {!isCurrent && (
                  <p className="text-[10px] uppercase tracking-wider text-pet-ink-soft font-mono">
                    {s.minXp.toLocaleString()} XP
                  </p>
                )}
                {isCurrent ? (
                  <HVZTag variant="chunky" color="gold">You are here</HVZTag>
                ) : reached ? (
                  <span className="text-xs text-pet-ink font-semibold">✓ Unlocked</span>
                ) : ready ? (
                  <span className="text-xs text-pet-ink font-bold">✨ Ready!</span>
                ) : (
                  <span className="text-xs text-pet-ink-soft">Locked</span>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      {atMax ? (
        <div className="mt-4 rounded-hfz-md border-2 border-pet-gold-dark bg-pet-gold/15 p-3">
          <p className="text-xs text-pet-gold-dark font-bold">
            👑 Fully evolved — you’re a Legend.
          </p>
        </div>
      ) : (
        // No progress bar here: the hero card's XPBar already shows it.
        <p className="text-sm text-pet-ink-soft mt-4">
          {isReady
            ? `Press the Evolve button on ${petName ?? 'your pet'}'s card to unlock the new look.`
            : 'Finish lessons to earn XP. When your pet has enough, an Evolve button appears on its card.'}
        </p>
      )}
    </HVZCard>
  )
}
