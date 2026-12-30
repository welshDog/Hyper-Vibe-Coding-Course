import type { ReactNode } from 'react'

type Props = {
  title: string
  /** Short extra on the right of the bar, so it says something while closed. */
  hint?: ReactNode
  children: ReactNode
}

/**
 * A bar on /pets that opens on tap. Native <details>, closed to start with, so
 * extras don't compete with the pet. The <h2> keeps it in the heading outline.
 */
export function FoldSection({ title, hint, children }: Props) {
  return (
    <details className="group flex flex-col gap-2">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 rounded-pet-chunky border-2 border-pet-ink/15 bg-pet-lilac/20 px-3 py-2 [&::-webkit-details-marker]:hidden">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-pet-ink-soft">{title}</h2>
        <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-pet-ink-soft">
          {hint}
          <span className="transition-transform group-open:rotate-180" aria-hidden>▾</span>
        </span>
      </summary>
      <div className="flex flex-col gap-2 pt-1">{children}</div>
    </details>
  )
}
