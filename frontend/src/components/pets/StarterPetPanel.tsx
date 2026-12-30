// What someone with no pet sees on /pets: a free first pet once they have
// finished a lesson, or the way to that lesson.
//
// The claim_starter_pet RPC makes the pet and checks the rules again itself.

import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { HVZButton, HVZCard } from '../ui/hvz'
import { SpeciesPicker } from './SpeciesPicker'
import { useCourseProgress } from '../../hooks/useCourseProgress'
import { inLessonOrder } from '../../lib/lessonPath'
import { getSpecies, STARTER_SPECIES, type SpeciesId } from '../../lib/species'
import { supabase } from '../../lib/supabase'

const PROBLEM: Record<string, string> = {
  no_lesson_yet:     'Finish your first lesson, then come back to hatch your pet.',
  already_have_pet:  'You already have a pet. Reload the page to see it.',
  bad_name:          'Pick a name between 1 and 32 letters long.',
  bad_species:       'That pet isn’t one of the free ones. Pick another.',
  not_authenticated: 'Please sign in again, then hatch your pet.',
}

export function StarterPetPanel({ onHatched }: { onHatched: (petName: string) => void }) {
  const { loading, lessons, completions } = useCourseProgress()
  const [speciesId, setSpeciesId] = useState<SpeciesId | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  if (loading) {
    return <HVZCard variant="chunky"><p className="text-sm text-pet-ink-soft">Checking your lessons…</p></HVZCard>
  }
  if (!completions) {
    return (
      <HVZCard variant="chunky">
        <p className="text-sm text-pet-ink">We couldn’t check your lessons just now. Reload the page to try again.</p>
      </HVZCard>
    )
  }
  if (completions.length === 0) {
    const first = lessons?.length ? inLessonOrder(lessons)[0] : null
    return (
      <HVZCard variant="chunky">
        <div className="flex flex-col items-start gap-4">
          <div>
            <h3 className="text-xl font-bold text-pet-ink">🥚 Your free pet is waiting</h3>
            <p className="mt-1 text-sm text-pet-ink-soft">Finish your first lesson, then come back here to hatch it.</p>
          </div>
          <Link
            to={first ? `/courses/${first.slug}` : '/courses'}
            className="inline-flex min-h-[44px] items-center justify-center rounded-pet-chunky border-4 border-pet-ink bg-pet-slime px-6 py-2.5 text-sm font-bold text-pet-ink no-underline shadow-pet-pop-sm transition-transform hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-pet-slime-dark/40"
          >
            Go to your first lesson →
          </Link>
        </div>
      </HVZCard>
    )
  }

  const species = speciesId ? getSpecies(speciesId) : null
  const petName = name.trim()

  const hatch = async (e: FormEvent) => {
    e.preventDefault()
    if (!speciesId || !petName || busy) return
    setBusy(true)
    setProblem(null)
    const { data, error } = await supabase.rpc('claim_starter_pet', { p_species_id: speciesId, p_pet_name: petName })
    const result = data as { ok?: boolean; error?: string } | null
    setBusy(false)
    if (error || !result?.ok) {
      console.error('[claim_starter_pet] failed:', result?.error ?? error?.message)
      setProblem(PROBLEM[result?.error ?? ''] ?? 'Your pet didn’t hatch this time. Give it another go.')
      return
    }
    onHatched(petName)
  }

  return (
    <HVZCard variant="chunky">
      <form onSubmit={hatch} className="flex flex-col gap-5">
        <div>
          <h3 className="text-xl font-bold text-pet-ink">🥚 Hatch your free pet</h3>
          <p className="mt-1 text-sm text-pet-ink-soft">You finished a lesson, so your first pet is on us. Pick one:</p>
        </div>
        <SpeciesPicker species={STARTER_SPECIES} selected={speciesId} onSelect={setSpeciesId} disabled={busy} />
        {species && (
          <div className="flex flex-col gap-4 border-t-2 border-pet-ink/10 pt-5">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-bold text-pet-ink">Name your {species.displayName}</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={32}
                autoComplete="off"
                placeholder="e.g. Sparkle"
                className="rounded-pet-chunky border-4 border-pet-ink bg-pet-cream px-3 py-2 text-pet-ink placeholder:text-pet-ink-soft/50 focus:outline-none focus:ring-2 focus:ring-pet-slime-dark/40"
              />
            </label>
            <HVZButton type="submit" variant="gold" size="lg" chunky disabled={!petName || busy}>
              {busy ? 'Hatching…' : petName ? `Hatch ${petName} 🐣` : 'Give your pet a name first'}
            </HVZButton>
          </div>
        )}
        {problem && <p role="alert" className="text-sm font-medium text-red-700">{problem}</p>}
      </form>
    </HVZCard>
  )
}
