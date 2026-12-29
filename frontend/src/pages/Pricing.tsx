import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { isLiveLink } from '../lib/stripe-links'
import { STRIPE_PRICE_IDS, type TierId } from '../lib/stripe-price-ids'

/** Shorthand so each tier's price fields read from the single source of
 *  truth in stripe-price-ids.ts instead of a second hardcoded copy. */
const priceOf = (id: TierId) => STRIPE_PRICE_IDS[id]

// ─────────────────────────────────────────────────────────────────────────────
// Stripe Payment Link URLs — set in Vercel env vars per environment (R2 in
// STRIPE_INTEGRATION_REPORT_2026-05-20). A plan can only be bought when its link
// is a real one. Missing or Stripe test links show "Opening soon" instead, so
// nobody lands on a checkout that can't work. Putting live links in Vercel
// opens the buttons by itself.
// ─────────────────────────────────────────────────────────────────────────────
const STRIPE_LINKS: Record<string, string | undefined> = {
  starter: import.meta.env.VITE_STRIPE_STARTER_URL,
  pro: import.meta.env.VITE_STRIPE_PRO_URL,
  builder: import.meta.env.VITE_STRIPE_BUILDER_URL,
  builderMonthly: import.meta.env.VITE_STRIPE_BUILDER_MONTHLY_URL,
  architect: import.meta.env.VITE_STRIPE_ARCHITECT_URL,
  architectMonthly: import.meta.env.VITE_STRIPE_ARCHITECT_MONTHLY_URL,
  hyperLegend: import.meta.env.VITE_STRIPE_HYPER_LEGEND_URL,
  hyperLegendMonthly: import.meta.env.VITE_STRIPE_HYPER_LEGEND_MONTHLY_URL,
}

type BillingMode = 'once' | 'monthly'

interface Tier {
  id: string
  emoji: string
  name: string
  tagline: string
  priceOnce: number
  priceMonthly: number | null
  /** 12 × monthly − one-time. Drives the "save £X over a year" nudge. */
  yearlySaving: number | null
  broskiTokens: number
  /** Builder is the hero — larger card, purple ring + glow. */
  hero: boolean
  /** Top banner ribbon copy (null = no banner). */
  badge: string | null
  /** Banner + CTA gradient. Legend's yellow→orange is the documented
   *  brand-guard exception; every other tier uses purple/blue/indigo/green. */
  gradient: string
  /** Card ring colour — purple for hero, subtle gray-700 for others. */
  ring: string
  /** Card outer glow on the hero only. */
  glow: string
  /** Tailwind text colour for CTA label (black on yellow for AA contrast). */
  ctaText: string
  /** Extras only. The lessons, quizzes and certificate are free, so never list them here. */
  features: string[]
  oneTimeKey: keyof typeof STRIPE_LINKS
  monthlyKey: keyof typeof STRIPE_LINKS | null
}

const TIERS: Tier[] = [
  {
    id: 'starter',
    emoji: '🌱',
    name: 'Starter',
    tagline: 'A small thank you.',
    priceOnce: priceOf('starter').amountOnce,
    priceMonthly: null,
    yearlySaving: null,
    broskiTokens: 100,
    hero: false,
    badge: null,
    gradient: 'from-green-500 to-emerald-600',
    ring: 'ring-green-500/30',
    glow: '',
    ctaText: 'text-white',
    features: [
      '100 BROski$ added to your account',
    ],
    oneTimeKey: 'starter',
    monthlyKey: null,
  },
  {
    id: 'pro',
    emoji: '⚡',
    name: 'Pro',
    tagline: 'A bigger coin boost.',
    priceOnce: priceOf('pro').amountOnce,
    priceMonthly: null,
    yearlySaving: null,
    broskiTokens: 300,
    hero: false,
    badge: null,
    gradient: 'from-blue-500 to-cyan-600',
    ring: 'ring-blue-500/30',
    glow: '',
    ctaText: 'text-white',
    features: [
      '300 BROski$ added to your account',
    ],
    oneTimeKey: 'pro',
    monthlyKey: null,
  },
  {
    id: 'builder',
    emoji: '🔥',
    name: 'Builder',
    tagline: "Coins, plus help when you're stuck.",
    priceOnce: priceOf('builder').amountOnce,
    priceMonthly: priceOf('builder').amountMonthly!,
    yearlySaving: priceOf('builder').amountMonthly! * 12 - priceOf('builder').amountOnce,
    broskiTokens: 800,
    hero: true,
    badge: '💜 Our Pick',
    gradient: 'from-purple-500 to-violet-600',
    ring: 'ring-purple-500',
    glow: 'shadow-2xl shadow-purple-500/40',
    ctaText: 'text-white',
    features: [
      '800 BROski$ added to your account',
      'Priority Discord support',
      'BROski Elite 🔥 badge',
    ],
    oneTimeKey: 'builder',
    monthlyKey: 'builderMonthly',
  },
  {
    id: 'architect',
    emoji: '🏛️',
    name: 'Architect',
    tagline: 'More coins and closer support.',
    priceOnce: priceOf('architect').amountOnce,
    priceMonthly: priceOf('architect').amountMonthly!,
    yearlySaving: priceOf('architect').amountMonthly! * 12 - priceOf('architect').amountOnce,
    broskiTokens: 1500,
    hero: false,
    badge: null,
    gradient: 'from-indigo-500 to-purple-600',
    ring: 'ring-indigo-500/40',
    glow: '',
    ctaText: 'text-white',
    features: [
      '1,500 BROski$ added to your account',
      'Priority Discord support',
      'BROski Elite 🔥 badge',
      'BROskiPet custom evolution',
      'VIP Discord channel',
    ],
    oneTimeKey: 'architect',
    monthlyKey: 'architectMonthly',
  },
  {
    id: 'hyper-legend',
    emoji: '🐶',
    name: 'Hyper Legend',
    tagline: 'Top of the ladder.',
    priceOnce: priceOf('hyper-legend').amountOnce,
    priceMonthly: priceOf('hyper-legend').amountMonthly!,
    yearlySaving: priceOf('hyper-legend').amountMonthly! * 12 - priceOf('hyper-legend').amountOnce,
    broskiTokens: 2500,
    hero: false,
    // brand-guard: yellow→orange is the documented Legend exception.
    badge: '♾️ Legend Status',
    gradient: 'from-yellow-400 to-orange-500',
    ring: 'ring-yellow-400/50',
    glow: '',
    // Yellow background → black text needed for AA contrast.
    ctaText: 'text-black',
    features: [
      '2,500 BROski$ added to your account',
      'Everything in Architect',
      'Hall of Legends on GitHub',
      'Direct welshDog Q&A',
      'Legend ♾️ status for life',
    ],
    oneTimeKey: 'hyperLegend',
    monthlyKey: 'hyperLegendMonthly',
  },
]

/** The live checkout link for a tier and billing choice, or null while it isn't open. */
function checkoutUrl(tier: Tier, billing: BillingMode): string | null {
  const url = STRIPE_LINKS[billing === 'monthly' && tier.monthlyKey ? tier.monthlyKey : tier.oneTimeKey]
  return isLiveLink(url) ? url : null
}

const FREE_FOR_EVERYONE = [
  'All 30 lessons',
  'Quizzes and practical tasks',
  'XP and BROski$ for every lesson you finish',
  'A certificate when you finish the course',
  'The Discord community',
]

export default function Pricing() {
  const [billing, setBilling] = useState<BillingMode>('once')
  const plansOpen = TIERS.some((t) => checkoutUrl(t, billing) !== null)

  const monthlyOnlyTiersHidden = useMemo(
    () => TIERS.filter((t) => t.monthlyKey !== null).length,
    [],
  )

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Hero */}
      <header className="text-center pt-16 pb-8 px-4">
        <div className="text-5xl mb-4" aria-hidden="true">🐶♾️</div>
        <h1 className="text-4xl md:text-5xl font-black mb-4">Pick Your Vibe Level</h1>
        <p className="text-gray-400 text-lg max-w-2xl mx-auto">
          Built for <span className="text-purple-400 font-bold">ADHD, dyslexic &amp; autistic minds</span>.
          No gatekeeping. No syntax walls. Just you, AI, and an empire you built.
        </p>
      </header>

      {/* The course itself */}
      <section aria-labelledby="free-heading" className="max-w-2xl mx-auto px-4 pb-14">
        <div className="rounded-2xl bg-gray-900/80 ring-2 ring-emerald-500/60 p-6 sm:p-8">
          <h2 id="free-heading" className="text-2xl md:text-3xl font-black">The whole course is free</h2>
          <p className="text-gray-300 mt-2">You can read every lesson right now. Make a free account to take the quizzes and save your progress.</p>
          <ul className="mt-5 space-y-2">
            {FREE_FOR_EVERYONE.map((f) => (
              <li key={f} className="flex items-start gap-2 text-gray-200">
                <span className="text-emerald-400 flex-shrink-0" aria-hidden="true">✓</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <Link
            to="/courses"
            className="mt-6 block w-full text-center py-3 px-6 rounded-xl font-black text-lg bg-emerald-400 text-gray-950 hover:bg-emerald-300 transition-colors focus:outline-none focus:ring-2 focus:ring-white"
          >
            Start lesson 1 →
          </Link>
        </div>
      </section>

      {/* Optional plans */}
      <div className="text-center px-4 mb-8">
        <h2 className="text-2xl md:text-3xl font-black mb-2">Want some extras?</h2>
        <p className="text-gray-400 max-w-xl mx-auto">
          {plansOpen
            ? "These plans are optional. They add BROski$ and support, and you don't need one to finish the course."
            : "These optional plans aren't open yet. You don't need one to finish the course."}
        </p>
      </div>

      {/* Billing toggle */}
      <div className="px-4 mb-10 flex flex-col items-center gap-2">
        <div
          role="tablist"
          aria-label="Billing frequency"
          className="inline-flex p-1 rounded-full bg-gray-900 border border-gray-800"
        >
          <button
            role="tab"
            aria-selected={billing === 'once'}
            onClick={() => setBilling('once')}
            className={`px-5 py-2 text-sm font-bold rounded-full transition-all duration-200 ${
              billing === 'once'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            One-time
          </button>
          <button
            role="tab"
            aria-selected={billing === 'monthly'}
            onClick={() => setBilling('monthly')}
            className={`px-5 py-2 text-sm font-bold rounded-full transition-all duration-200 ${
              billing === 'monthly'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Monthly
          </button>
        </div>
        <p className="text-xs text-gray-400">
          {billing === 'once'
            ? 'Pay once. No subscription guilt.'
            : `Available on ${monthlyOnlyTiersHidden} tiers. One-time saves more long-term.`}
        </p>
      </div>

      {/* Tier Cards */}
      <div className="max-w-7xl mx-auto px-4 pb-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 items-stretch">
        {TIERS.map((tier) => {
          const showMonthly = billing === 'monthly' && tier.priceMonthly !== null
          const displayPrice = showMonthly ? tier.priceMonthly! : tier.priceOnce
          const displaySuffix = showMonthly ? '/mo' : ''
          const oneTimeOnly = tier.priceMonthly === null
          const url = checkoutUrl(tier, billing)
          return (
            <article
              key={tier.id}
              className={`relative flex flex-col rounded-2xl bg-gray-900/80 backdrop-blur-sm overflow-hidden ring-1 ${tier.ring} ${
                tier.hero
                  ? `lg:scale-105 lg:-my-2 ring-2 ${tier.glow} z-10`
                  : 'shadow-lg shadow-black/40'
              }`}
            >
              {tier.badge && (
                <div
                  className={`bg-gradient-to-r ${tier.gradient} ${
                    tier.id === 'hyper-legend' ? 'text-black' : 'text-white'
                  } text-xs font-black text-center py-2 tracking-wider`}
                >
                  {tier.badge}
                </div>
              )}

              <div className="p-6 flex flex-col flex-1">
                {/* Header */}
                <div className="mb-5">
                  <div className="text-4xl mb-2" aria-hidden="true">{tier.emoji}</div>
                  <h3 className="text-2xl font-black">{tier.name}</h3>
                  <p className="text-gray-400 text-sm mt-1">{tier.tagline}</p>
                </div>

                {/* Price */}
                <div className="mb-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-black">£{displayPrice}</span>
                    <span className="text-gray-400 text-sm">
                      {showMonthly ? displaySuffix : 'one-time'}
                    </span>
                  </div>
                  {billing === 'monthly' && oneTimeOnly && (
                    <p className="mt-1 text-xs text-gray-400">One-time only</p>
                  )}
                  {!showMonthly && tier.yearlySaving !== null && tier.priceMonthly !== null && (
                    <p className="mt-1 text-xs text-emerald-400">
                      Save £{tier.yearlySaving}/year vs £{tier.priceMonthly}/mo ✅
                    </p>
                  )}
                  {showMonthly && tier.yearlySaving !== null && (
                    <p className="mt-1 text-xs text-amber-300">
                      One-time saves you £{tier.yearlySaving} over a year ✨
                    </p>
                  )}
                  {/* BROski$ pill */}
                  <div className="mt-3 inline-flex items-center gap-1 bg-yellow-900/30 border border-yellow-500/40 rounded-full px-3 py-1 text-xs font-bold text-yellow-300">
                    💰 {tier.broskiTokens.toLocaleString()} BROski$
                  </div>
                </div>

                {/* CTA */}
                {url ? (
                  <a
                    href={url}
                    className={`block w-full text-center py-3 px-6 rounded-xl font-black text-lg mb-6 transition-transform duration-200 bg-gradient-to-r ${tier.gradient} ${tier.ctaText} shadow-lg hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-white/40`}
                  >
                    Get {tier.name} {tier.emoji}
                  </a>
                ) : (
                  <p className="w-full text-center py-3 px-6 rounded-xl font-bold mb-6 bg-gray-800 border border-gray-700 text-gray-300">
                    Opening soon
                  </p>
                )}

                {/* Features */}
                <ul className="space-y-2 flex-1">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-300">
                      <span className="text-emerald-400 mt-0.5 flex-shrink-0" aria-hidden="true">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          )
        })}
      </div>

      {/* FAQ */}
      <section className="max-w-2xl mx-auto px-4 pb-16 text-center">
        <h2 className="text-xl font-bold mb-4 text-gray-300">Common Questions</h2>
        <div className="space-y-4 text-left">
          {[
            ['Do I need coding experience?', 'Zero. Module 1 starts with setting up your brain — not your IDE. If you can type, you can Vibe Code.'],
            ['Do I have to pay?', 'No. Every lesson, every quiz and the certificate are free. Plans only add extras.'],
            ['Can I upgrade later?', 'Yes! Just pay the difference. Ping us on Discord and we\'ll sort it.'],
            ['What if I get stuck?', 'Every module has a ✨ Practical Task and BROski AI is in your corner 24/7. Plus Discord crew.'],
            ['Is this ND-friendly?', 'Built by an ND dev, for ND devs. Short sentences, chunked tasks, emojis, BROski$ rewards. Always.'],
            ['One-time vs monthly?', 'One-time means you pay once. Monthly spreads the cost, but 12 months of monthly always costs more.'],
          ].map(([q, a]) => (
            <div key={q} className="bg-gray-900 rounded-xl p-4 border border-gray-800">
              <p className="font-bold text-white mb-1">{q}</p>
              <p className="text-gray-400 text-sm">{a}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-gray-400 text-xs">
          Payments powered by Stripe 🔒 · All prices include VAT · Built by welshDog 🐶♾️ Llanelli, Wales
        </p>
      </section>
    </div>
  )
}
