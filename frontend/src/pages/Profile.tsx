import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../context/auth';
import { Input } from '../components/ui/Input';
import { LoyaltyTierBadge } from '../components/LoyaltyTierBadge';
import MyCourseCard from '../components/lesson/MyCourseCard';
import { useCourseProgress } from '../hooks/useCourseProgress';
import { badgesFor } from '../lib/badges';
import { ShoppingBag } from 'lucide-react';
import {
  HVZButton,
  HVZCard,
  HVZTag,
} from '../components/ui/hvz';
import DiscordLinkSection from '../components/DiscordLinkSection';
import DeleteAccount from '../components/DeleteAccount';

// ── Types ─────────────────────────────────────────────────────────────────────

type LoyaltyTierRow = {
  tier: 'bronze' | 'silver' | 'gold' | 'hyper';
  lifetime_earned: number;
};

type FulfillmentMetadata = {
  provision_status?: 'pending' | 'provisioned' | 'failed';
  mission_control_url?: string | null;
};

type ShopPurchaseWithItem = {
  id: string;
  item_id: string;
  spent_tokens: number;
  purchased_at: string;
  used_at: string | null;
  fulfillment_metadata: FulfillmentMetadata | null;
  /** One item, not a list: each purchase points at a single shop item. */
  shop_items: {
    name: string;
    category: string;
    metadata: { type?: string; content_url?: string; cosmetic?: string; effect_type?: string } | null;
  } | null;
};

const PET_LOOKS = new Set(['pet_aura', 'pet_frame', 'pet_badge', 'pet_background']);
// Having it is the whole point. Matches what the Shop says about these.
const KEEPSAKES = new Set(['frame', 'event', 'food', 'toys', 'hygiene', 'pet_care', 'pet_boost', 'sacred']);
const FIRST_PURCHASES = 6;

// ── Avatar ────────────────────────────────────────────────────────────────────

function Avatar({
  name,
  url,
  size = 'lg',
  frame = null,
}: {
  name: string;
  url?: string | null;
  size?: 'sm' | 'lg';
  frame?: 'gold' | null;
}) {
  const dim = size === 'lg' ? 'h-24 w-24 text-3xl' : 'h-10 w-10 text-sm';
  const initial = name?.charAt(0)?.toUpperCase() ?? '?';

  const frameStyle: React.CSSProperties =
    frame === 'gold'
      ? {
          border: '2px solid var(--color-gold-light)',
          boxShadow:
            '0 0 0 4px rgba(245,158,11,0.2), 0 0 24px rgba(245,158,11,0.45)',
        }
      : {
          border: '2px solid var(--color-violet-lt)',
          boxShadow:
            '0 0 0 4px rgba(168,85,247,0.15), 0 0 20px rgba(168,85,247,0.3)',
        };

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        className={`${dim} rounded-full object-cover`}
        style={frameStyle}
      />
    );
  }
  return (
    <div
      className={`${dim} rounded-full flex items-center justify-center font-display font-extrabold text-white`}
      style={{
        background: 'linear-gradient(135deg, var(--color-hyper-violet), var(--color-neon-cyan))',
        ...frameStyle,
      }}
    >
      {initial}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export default function Profile() {
  const { user, setUser } = useAuthStore();

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url ?? '');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const progress = useCourseProgress();
  const [showAllPurchases, setShowAllPurchases] = useState(false);
  const [loyaltyTier, setLoyaltyTier] = useState<LoyaltyTierRow | null>(null);
  const [shopPurchases, setShopPurchases] = useState<ShopPurchaseWithItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    const nextFullName = user?.full_name ?? '';
    const nextAvatarUrl = user?.avatar_url ?? '';
    queueMicrotask(() => {
      setFullName(nextFullName);
      setAvatarUrl(nextAvatarUrl);
    });
  }, [user?.id, user?.full_name, user?.avatar_url]);

  useEffect(() => {
    if (!user) return;
    async function fetchData() {
      const [tierRes, purchasesRes] = await Promise.all([
        supabase
          .from('user_loyalty_tier')
          .select('tier, lifetime_earned')
          .eq('user_id', user!.id)
          .maybeSingle(),
        supabase
          .from('shop_purchases')
          .select('id, item_id, spent_tokens, purchased_at, used_at, fulfillment_metadata, shop_items(name, category, metadata)')
          .eq('user_id', user!.id)
          .order('purchased_at', { ascending: false }),
      ]);
      if (!tierRes.error && tierRes.data) setLoyaltyTier(tierRes.data as LoyaltyTierRow);
      if (!purchasesRes.error) setShopPurchases((purchasesRes.data ?? []) as unknown as ShopPurchaseWithItem[]);
      setLoadingData(false);
    }
    void fetchData();
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setSaveMsg(null);

    const updates = {
      full_name: fullName.trim() || null,
      avatar_url: avatarUrl.trim() || null,
    };

    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();

    if (error) {
      setSaveMsg({ ok: false, text: "Hmm, let's try that again 🔄" });
    } else {
      setUser({ ...user, ...data });
      setSaveMsg({ ok: true, text: 'Profile updated! 🎉' });
      setTimeout(() => setSaveMsg(null), 3000);
    }
    setSaving(false);
  };

  if (!user) return null;

  const displayName = user.full_name ?? user.email ?? 'You';
  const memberSince = new Date(user.created_at).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });

  const ownsGoldFrame = shopPurchases.some(
    (p) => p.shop_items?.metadata?.cosmetic === 'gold_frame',
  );

  const { lessons, completions } = progress;
  const badges = lessons?.length && completions ? badgesFor(lessons, completions) : null;
  const earned = badges?.filter((b) => b.earned).length ?? 0;
  const lessonsDone = completions ? lessons?.filter((l) => completions.some((c) => c.module_id === l.id)).length : null;

  function renderDelivery(p: ShopPurchaseWithItem) {
    const si = p.shop_items;
    const cat = si?.category;
    const meta = si?.metadata;
    const fm = p.fulfillment_metadata;

    if (meta?.type === 'agent_access') {
      if (fm?.provision_status === 'provisioned' && fm.mission_control_url) {
        return (
          <a
            href={fm.mission_control_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-hfz-cyan hover:text-hfz-violet-light transition-colors font-semibold no-underline"
          >
            Mission Control ↗
          </a>
        );
      }
      if (fm?.provision_status === 'failed') {
        return <span className="text-hfz-danger">Failed — ping support</span>;
      }
      return <span className="text-hfz-text-secondary">Not ready yet</span>;
    }

    if (cat === 'prompt_pack' || cat === 'bonus_content') {
      return meta?.content_url ? (
        <a
          href={meta.content_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-hfz-cyan hover:text-hfz-violet-light transition-colors font-semibold no-underline"
        >
          Open ↗
        </a>
      ) : (
        <span className="text-hfz-pink">Dropping soon 🎁</span>
      );
    }

    if (cat === 'cosmetic') {
      return <span className="text-hfz-mint">Equipped ✨</span>;
    }

    if (p.used_at) return <span className="text-hfz-text-secondary">Used</span>;

    if (cat && (PET_LOOKS.has(cat) || (KEEPSAKES.has(cat) && meta?.effect_type))) {
      return (
        <Link to="/pets" className="text-hfz-cyan hover:text-hfz-violet-light transition-colors font-semibold no-underline">
          {PET_LOOKS.has(cat) ? 'Put it on your pet →' : 'Use it on your pet →'}
        </Link>
      );
    }

    if (cat && KEEPSAKES.has(cat)) return <span className="text-hfz-mint">In your collection ✨</span>;

    if (cat === 'coaching') return <span className="text-hfz-text-secondary">We'll message you on Discord</span>;

    return <span className="text-hfz-text-secondary">Yours</span>;
  }

  return (
    <div className="bg-hfz-space-black min-h-screen py-12 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
        {/* Hero */}
        <div className="flex items-center gap-6 flex-wrap">
          <Avatar
            name={displayName}
            url={user.avatar_url}
            size="lg"
            frame={ownsGoldFrame ? 'gold' : null}
          />
          <div className="flex-1 min-w-0">
            <HVZTag color="violet">👤 Your Z0ne</HVZTag>
            <h1
              className="font-display font-extrabold text-2xl sm:text-3xl text-hfz-text-primary mt-2 truncate"
              style={{
                background: 'none',
                WebkitTextFillColor: 'unset',
                letterSpacing: '-0.01em',
              }}
            >
              {displayName}
            </h1>
            <p className="text-sm text-hfz-text-secondary mt-1 truncate">{user.email}</p>
            <p className="text-xs text-hfz-text-disabled mt-1 font-mono uppercase tracking-hfz-label">
              Member since {memberSince}
            </p>
          </div>
        </div>

        {/* Stats strip */}
        <HVZCard padding={0} style={{ overflow: 'hidden' }}>
          <div className="grid grid-cols-2 sm:grid-cols-4">
            <Link
              to="/tokens"
              className="flex flex-col items-center justify-center py-5 px-3 no-underline border-r border-hfz-border-violet hover:bg-hfz-gold/5 transition-colors"
            >
              <span className="font-display font-extrabold text-2xl text-hfz-gold-light">
                🪙 {(user.broski_tokens ?? 0).toLocaleString()}
              </span>
              <span className="text-xs text-hfz-text-secondary mt-1 font-mono uppercase tracking-hfz-label">
                BROski$
              </span>
            </Link>
            <div className="flex flex-col items-center justify-center py-5 px-3 sm:border-r border-hfz-border-violet">
              <span className="font-display font-extrabold text-2xl text-hfz-violet-light">
                {lessons?.length && lessonsDone != null ? `${lessonsDone}/${lessons.length}` : '—'}
              </span>
              <span className="text-xs text-hfz-text-secondary mt-1 font-mono uppercase tracking-hfz-label">
                Lessons
              </span>
            </div>
            <div className="flex flex-col items-center justify-center py-5 px-3 border-t sm:border-t-0 border-r border-hfz-border-violet">
              <span className="font-display font-extrabold text-2xl text-hfz-cyan">
                {badges ? earned : '—'}
              </span>
              <span className="text-xs text-hfz-text-secondary mt-1 font-mono uppercase tracking-hfz-label">
                {earned === 1 ? 'Badge' : 'Badges'}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center py-5 px-3 gap-1.5 border-t sm:border-t-0 border-hfz-border-violet">
              {loyaltyTier ? (
                <LoyaltyTierBadge tier={loyaltyTier.tier} size="sm" />
              ) : (
                <span className="text-sm font-bold text-hfz-text-disabled">—</span>
              )}
              <span className="text-xs text-hfz-text-secondary font-mono uppercase tracking-hfz-label">
                Tier
              </span>
            </div>
          </div>
        </HVZCard>

        {/* My learning */}
        <section>
          <h2
            className="font-display font-bold text-hfz-h3 text-hfz-text-primary mb-4"
            style={{ background: 'none', WebkitTextFillColor: 'unset' }}
          >
            My learning
          </h2>
          <MyCourseCard {...progress} />
        </section>

        {/* Badges */}
        <section>
          <h2
            className="font-display font-bold text-hfz-h3 text-hfz-text-primary mb-4"
            style={{ background: 'none', WebkitTextFillColor: 'unset' }}
          >
            Badges
          </h2>
          {progress.loading ? (
            <div className="h-28 rounded-hfz-md border border-hfz-border-violet bg-hfz-midnight animate-pulse" />
          ) : !badges ? (
            <p className="m-0 text-base text-hfz-text-secondary">Couldn't load your badges just now. Nothing is lost.</p>
          ) : (
            <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3">
              {badges.map((b) => (
                <li
                  key={b.name}
                  className={`flex flex-col items-center rounded-hfz-md border px-3 py-4 text-center ${
                    b.earned ? 'border-hfz-violet-light/50 bg-hfz-violet/15' : 'border-dashed border-hfz-border-violet'
                  }`}
                >
                  <span className={`text-3xl ${b.earned ? '' : 'opacity-40 grayscale'}`} aria-hidden>{b.emoji}</span>
                  <span className={`mt-2 text-base font-semibold ${b.earned ? 'text-hfz-text-primary' : 'text-hfz-text-secondary'}`}>
                    {b.name}
                  </span>
                  <span className={`mt-1 text-sm ${b.earned ? 'text-hfz-mint' : 'text-hfz-text-secondary'}`}>
                    {b.earned ? '✓ Earned' : b.how}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Purchases */}
        <section>
          <h2
            className="font-display font-bold text-hfz-h3 text-hfz-text-primary mb-4"
            style={{ background: 'none', WebkitTextFillColor: 'unset' }}
          >
            My purchases
          </h2>
          {loadingData ? (
            <div className="flex flex-col gap-2">
              {[...Array(2)].map((_, i) => (
                <div
                  key={i}
                  className="h-14 rounded-hfz-md border border-hfz-border-violet bg-hfz-midnight animate-pulse"
                />
              ))}
            </div>
          ) : shopPurchases.length === 0 ? (
            <HVZCard padding={32}>
              <div className="text-center">
                <ShoppingBag className="h-8 w-8 text-hfz-text-disabled mx-auto mb-3" aria-hidden />
                <p className="text-base text-hfz-text-secondary mb-3">
                  No purchases yet — visit the Shop! 🛒
                </p>
                <Link to="/shop" className="no-underline">
                  <HVZButton variant="ghost" size="sm">
                    Browse the BROski$ Shop →
                  </HVZButton>
                </Link>
              </div>
            </HVZCard>
          ) : (
            <HVZCard padding={0} style={{ overflow: 'hidden' }}>
              <table className="w-full text-sm">
                <thead className="border-b border-hfz-border-violet bg-hfz-violet/5">
                  <tr>
                    <th className="text-left px-4 py-3 font-mono uppercase text-xs tracking-hfz-caps text-hfz-text-secondary">
                      Item
                    </th>
                    <th className="text-left px-4 py-3 font-mono uppercase text-xs tracking-hfz-caps text-hfz-text-secondary">
                      Delivery
                    </th>
                    <th className="text-right px-4 py-3 font-mono uppercase text-xs tracking-hfz-caps text-hfz-text-secondary">
                      Spent
                    </th>
                    <th className="text-right px-4 py-3 font-mono uppercase text-xs tracking-hfz-caps text-hfz-text-secondary hidden sm:table-cell">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hfz-border-violet">
                  {(showAllPurchases ? shopPurchases : shopPurchases.slice(0, FIRST_PURCHASES)).map((p) => (
                    <tr key={p.id} className="hover:bg-hfz-violet/5 transition-colors">
                      <td className="px-4 py-3 text-hfz-text-primary font-medium">
                        {p.shop_items?.name ?? 'Shop item'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {renderDelivery(p)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-hfz-gold-light tabular-nums font-mono">
                        -{p.spent_tokens.toLocaleString()} 🪙
                      </td>
                      <td className="px-4 py-3 text-right text-hfz-text-secondary hidden sm:table-cell font-mono text-xs">
                        {new Date(p.purchased_at).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!showAllPurchases && shopPurchases.length > FIRST_PURCHASES && (
                <button
                  type="button"
                  onClick={() => setShowAllPurchases(true)}
                  className="w-full border-t border-hfz-border-violet px-4 py-3 text-sm font-semibold text-hfz-cyan hover:bg-hfz-violet/5"
                >
                  Show all {shopPurchases.length} purchases
                </button>
              )}
            </HVZCard>
          )}
        </section>

        {/* Edit form */}
        <section>
          <h2
            className="font-display font-bold text-hfz-h3 text-hfz-text-primary mb-4"
            style={{ background: 'none', WebkitTextFillColor: 'unset' }}
          >
            Edit profile
          </h2>
          <HVZCard padding={24}>
            <form onSubmit={handleSave} className="flex flex-col gap-5">
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-sm font-semibold text-hfz-text-primary mb-2"
                >
                  Display name
                </label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="What should we call you?"
                  required
                  maxLength={100}
                />
              </div>
              <div>
                <label
                  htmlFor="avatarUrl"
                  className="block text-sm font-semibold text-hfz-text-primary mb-2"
                >
                  Avatar URL{' '}
                  <span className="text-hfz-text-secondary font-normal text-xs">(optional)</span>
                </label>
                <Input
                  id="avatarUrl"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  type="url"
                />
                <p className="text-xs text-hfz-text-secondary mt-2">
                  Paste a direct image URL. Leave blank to use your initial.
                </p>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <HVZButton type="submit" variant="primary" size="md" disabled={saving}>
                  {saving ? 'Wiring up...' : 'Save changes'}
                </HVZButton>
                {saveMsg && (
                  <p
                    role="status"
                    className={`text-sm font-medium m-0 ${
                      saveMsg.ok ? 'text-hfz-mint' : 'text-hfz-danger'
                    }`}
                  >
                    {saveMsg.text}
                  </p>
                )}
              </div>
            </form>
          </HVZCard>
        </section>

        {/* Connected accounts */}
        <section>
          <h2
            className="font-display font-bold text-hfz-h3 text-hfz-text-primary mb-4"
            style={{ background: 'none', WebkitTextFillColor: 'unset' }}
          >
            Connected accounts
          </h2>
          <DiscordLinkSection />
        </section>

        <DeleteAccount />
      </div>
    </div>
  );
}
