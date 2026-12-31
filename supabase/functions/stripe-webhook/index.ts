// =============================================================
// 🔥 STRIPE WEBHOOK — SUPABASE EDGE FUNCTION
// Listens for Stripe payment events → awards BROski$ tokens
// Deploy: supabase functions deploy stripe-webhook
// =============================================================
import { serve } from 'https://deno.land/std@0.220.1/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import Stripe from 'https://esm.sh/stripe@16.6.0?target=deno';
import { resolveSupabaseAdminKey } from '../_shared/supabaseAdminKey.mjs';
import { resolveCourseIds } from './courseIds.mjs';

// Price ID → tier config (mirrors stripe/products.config.ts)
const PRICE_TO_TIER: Record<string, { tier: string; tokens: number; modules: number[] }> = {
  'price_1TbUiz2LoEeIEPVE51tuHofX': { tier: 'starter',      tokens: 100,  modules: [1] },
  'price_1TbUjB2LoEeIEPVEa3AEQywy': { tier: 'pro',          tokens: 300,  modules: [1,2,3,4] },
  'price_1TbUjN2LoEeIEPVEEyy4FxrL': { tier: 'builder',      tokens: 800,  modules: [1,2,3,4,5,6,7,8,9] },
  'price_1TbUjT2LoEeIEPVECfWtHePf': { tier: 'builder',      tokens: 800,  modules: [1,2,3,4,5,6,7,8,9] },
  'price_1TbUjf2LoEeIEPVEyHtcTurh': { tier: 'architect',    tokens: 1500, modules: [1,2,3,4,5,6,7,8,9,10,11] },
  'price_1TbUjl2LoEeIEPVEKKa17fza': { tier: 'architect',    tokens: 1500, modules: [1,2,3,4,5,6,7,8,9,10,11] },
  'price_1TbUjw2LoEeIEPVEIU4LKdZp': { tier: 'hyper_legend', tokens: 2500, modules: [1,2,3,4,5,6,7,8,9,10,11,12] },
  'price_1TbUk22LoEeIEPVEB6hpSFZt': { tier: 'hyper_legend', tokens: 2500, modules: [1,2,3,4,5,6,7,8,9,10,11,12] },
};

// The monthly prices above. Every other price is a one-off, owned for good.
const MONTHLY_PRICES = new Set([
  'price_1TbUjT2LoEeIEPVECfWtHePf',
  'price_1TbUjl2LoEeIEPVEKKa17fza',
  'price_1TbUk22LoEeIEPVEB6hpSFZt',
]);

// Bigger plans give more tokens, so tokens double as the plan's rank.
function planRank(tier: string | null): number {
  return Object.values(PRICE_TO_TIER).find((plan) => plan.tier === tier)?.tokens ?? 0;
}

// Newer Stripe API versions moved the price ID on an invoice line.
function invoicePriceId(invoice: Stripe.Invoice): string | undefined {
  const line = invoice.lines?.data?.[0] as any;
  return line?.price?.id ?? line?.pricing?.price_details?.price;
}

serve(async (req: Request) => {
  // TEST/LIVE dual-mode: each `_TEST` var falls back to the original
  // unsuffixed env var name so this deploys without breaking the
  // currently-working TEST webhook before the new LIVE secrets exist.
  const stripeSecretTest = (Deno.env.get('STRIPE_SECRET_KEY_TEST') ?? Deno.env.get('STRIPE_SECRET_KEY') ?? '').trim()
  const stripeSecretLive = (Deno.env.get('STRIPE_SECRET_KEY_LIVE') ?? '').trim()
  const webhookSecretTest = (Deno.env.get('STRIPE_WEBHOOK_SECRET_TEST') ?? Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '').trim()
  const webhookSecretLive = (Deno.env.get('STRIPE_WEBHOOK_SECRET_LIVE') ?? '').trim()

  const cryptoProvider = Stripe.createSubtleCryptoProvider()
  const supabaseAdminKey = resolveSupabaseAdminKey(
    {
      SUPABASE_SECRET_KEYS: Deno.env.get('SUPABASE_SECRET_KEYS') ?? '',
      SUPABASE_SECRET_KEY: Deno.env.get('SUPABASE_SECRET_KEY') ?? '',
    },
    'stripe_webhook',
  );

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    supabaseAdminKey
  );

  const signature = req.headers.get('stripe-signature') ?? req.headers.get('Stripe-Signature');
  const body = await req.text();

  // Signature verification doesn't use the API key, so any non-empty key
  // instantiates the client — the real mode-specific key is picked below,
  // after we know which secret actually verified the signature.
  const verifierClient = new Stripe(stripeSecretTest || stripeSecretLive || 'sk_missing', {
    apiVersion: '2024-04-10',
    httpClient: Stripe.createFetchHttpClient(),
  });

  // ✓ Verify the webhook signature — rejects anything not from Stripe.
  // Try TEST then LIVE; whichever one verifies determines the event's mode.
  let event: Stripe.Event | undefined;
  let mode: 'test' | 'live' | null = null;
  try {
    if (!signature) {
      throw new Error('missing_stripe_signature_header')
    }
    if (!webhookSecretTest && !webhookSecretLive) {
      throw new Error('missing_stripe_webhook_secret')
    }

    for (const [candidateMode, secret] of [['test', webhookSecretTest], ['live', webhookSecretLive]] as const) {
      if (!secret) continue
      try {
        event = await verifierClient.webhooks.constructEventAsync(
          body,
          signature,
          secret,
          undefined,
          cryptoProvider,
        )
        mode = candidateMode
        break
      } catch (_err) {
        // try the next candidate secret
      }
    }

    if (!event || !mode) {
      throw new Error('signature_verification_failed')
    }
    // Defense-in-depth: the secret that verified must agree with Stripe's
    // own livemode flag on the event, catching a misconfigured secret
    // pointed at the wrong mode's endpoint.
    if (event.livemode !== (mode === 'live')) {
      throw new Error('signature_verification_failed')
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown_error'
    const error =
      message === 'missing_stripe_signature_header' || message === 'missing_stripe_webhook_secret'
        ? message
        : 'signature_verification_failed'
    console.error('❌ Webhook signature verification failed:', err);
    return new Response(
      JSON.stringify({
        error,
        has_signature: Boolean(signature),
        has_webhook_secret_test: Boolean(webhookSecretTest),
        has_webhook_secret_live: Boolean(webhookSecretLive),
        has_stripe_secret_key_test: Boolean(stripeSecretTest),
        has_stripe_secret_key_live: Boolean(stripeSecretLive),
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    )
  }

  // Real API calls (e.g. listLineItems below) need a key matching the
  // resolved mode — a TEST key against a LIVE session (or vice versa) 404s.
  const resolvedSecretKey = mode === 'live' ? stripeSecretLive : stripeSecretTest
  if (!resolvedSecretKey) {
    // The signing secret for this mode is configured (that's how we got
    // here) but its matching API key isn't — e.g. STRIPE_WEBHOOK_SECRET_LIVE
    // set without STRIPE_SECRET_KEY_LIVE. Failing open here would silently
    // no-op every real purchase: the client would be created with an empty
    // key, every Stripe API call would fail, no tier/tokens/enrollment would
    // be granted, and the function would still return 200 so Stripe never
    // retries. Return a 5xx instead so Stripe's automatic retry has a chance
    // once the operator finishes configuring the missing key.
    console.error(`❌ Webhook verified a ${mode} event but STRIPE_SECRET_KEY_${mode.toUpperCase()} is not set`);
    return new Response(
      JSON.stringify({ error: `missing_stripe_secret_key_for_${mode}_mode` }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    )
  }
  const stripe = new Stripe(resolvedSecretKey, {
    apiVersion: '2024-04-10',
    httpClient: Stripe.createFetchHttpClient(),
  });

  const handledTypes = new Set([
    'checkout.session.completed',
    'payment_intent.succeeded',
    'customer.subscription.created',
    'customer.subscription.deleted',
    'invoice.payment_succeeded',
    'charge.refunded',
    'charge.dispute.created',
  ])

  if (!handledTypes.has(event.type)) {
    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { data: existingEvent } = await supabase
    .from('token_transactions')
    .select('id')
    .eq('source_id', event.id)
    .maybeSingle();
  if (existingEvent) {
    return new Response(JSON.stringify({ received: true, skipped: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const customerEmail = session.customer_details?.email ?? (session as any).customer_email ?? (session as any).receipt_email;
    let priceId =
      (session as any).metadata?.price_id
      ?? (session as any).line_items?.data?.[0]?.price?.id;
    const courseId = (session as any).client_reference_id ?? (session as any).metadata?.course_id ?? null;

    if (!priceId && session.id) {
      try {
        const items = await stripe.checkout.sessions.listLineItems(session.id, { limit: 1 });
        priceId = items.data?.[0]?.price?.id;
      } catch (_err) {
        priceId = priceId ?? null;
      }
    }

    const sessionPaymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id ?? session.id
    // Stripe also sends invoice.payment_succeeded for a subscription checkout.
    // Both messages know the invoice ID, so it marks them as one payment.
    const paymentRef =
      (typeof session.invoice === 'string' ? session.invoice : session.invoice?.id) ?? sessionPaymentIntentId

    if (customerEmail && priceId && PRICE_TO_TIER[priceId]) {
      await awardTokensAndUnlock(supabase, customerEmail, priceId, courseId, event.id, sessionPaymentIntentId, paymentRef);
    } else {
      await logUnmatchedPayment(supabase, {
        userEmail: customerEmail ?? null,
        stripePaymentIntentId: sessionPaymentIntentId,
        amountPence: session.amount_total ?? 0,
        currency: (session.currency ?? 'gbp').toLowerCase(),
        status: 'unmatched',
      })
      if (customerEmail && courseId) {
        await enrollVerifiedBuyer(supabase, customerEmail, courseId, event.id, paymentRef);
      }
    }
  }

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object as Stripe.PaymentIntent;
    const customerEmail =
      (intent as any).receipt_email
      ?? (intent as any).charges?.data?.[0]?.billing_details?.email
      ?? null;
    const priceId = (intent as any).metadata?.price_id ?? null;
    const courseId = (intent as any).metadata?.course_id ?? null;

    if (customerEmail && priceId && PRICE_TO_TIER[priceId]) {
      await awardTokensAndUnlock(supabase, customerEmail, priceId, courseId, event.id, intent.id, intent.id);
    } else {
      await logUnmatchedPayment(supabase, {
        userEmail: customerEmail ?? null,
        stripePaymentIntentId: intent.id,
        amountPence: (intent as any).amount_received ?? intent.amount ?? 0,
        currency: ((intent as any).currency ?? 'gbp').toLowerCase(),
        status: 'unmatched',
      })
    }
  }

  // ✓ Handle successful subscription creation (monthly plans)
  if (event.type === 'customer.subscription.created' || event.type === 'invoice.payment_succeeded') {
    const invoice = event.data.object as Stripe.Invoice;
    const customerEmail = invoice.customer_email;
    const priceId = invoicePriceId(invoice);
    // customer.subscription.created's object is actually a Subscription, not
    // an Invoice, so payment_intent won't resolve there — falls back to the
    // event id, which is only used if the user-lookup fallback path fires.
    const invoicePaymentIntentId =
      typeof (invoice as any).payment_intent === 'string'
        ? (invoice as any).payment_intent
        : (invoice as any).payment_intent?.id ?? event.id

    if (customerEmail && priceId && PRICE_TO_TIER[priceId]) {
      await awardTokensAndUnlock(supabase, customerEmail, priceId, null, event.id, invoicePaymentIntentId, invoice.id);
    }
  }

  // ✓ A monthly plan has ended
  if (event.type === 'customer.subscription.deleted') {
    const subscription = event.data.object as Stripe.Subscription;
    const priceId = subscription.items?.data?.[0]?.price?.id;
    if (priceId && PRICE_TO_TIER[priceId]) {
      const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;
      const customer = await stripe.customers.retrieve(customerId);
      const customerEmail = 'email' in customer ? customer.email : null;
      if (customerEmail) {
        // Not signed up yet: they keep the coins they paid for, but not the plan.
        await updateHeld(supabase, customerEmail, { tier: null }, priceId);
        await endMonthlyPlan(supabase, stripe, customerEmail);
      }
      else console.error('❌ Subscription ended: no email on customer', { customerId, eventId: event.id });
    }
  }

  // ✓ Mission C — Revoke access on refund or dispute
  if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created') {
    const charge = event.data.object as Stripe.Charge;
    const customerEmail = charge.billing_details?.email ?? charge.receipt_email;

    if (customerEmail) {
      await updateHeld(supabase, customerEmail, { status: 'refunded' });
      await revokeAccess(supabase, customerEmail, event.type, event.id);
    } else {
      console.error('❌ Refund/dispute: no email on charge', { chargeId: charge.id, eventId: event.id });
    }
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});

// =============================================================
// CORE: Award BROski$ tokens + unlock modules for a user
// =============================================================
async function awardTokensAndUnlock(
  supabase: ReturnType<typeof createClient>,
  email: string,
  priceId: string,
  courseId: string | null,
  eventId: string,
  stripePaymentIntentId: string,
  /** Same value for every Stripe message about one payment, so coins are paid once. */
  paymentRef: string
) {
  const config = PRICE_TO_TIER[priceId];
  if (!config) return;

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('id, subscription_tier, subscription_status')
    .eq('email', email.toLowerCase())
    .single();

  if (profileError || !profile) {
    console.error('❌ User not found for email:', email, '| event:', eventId);
    await logUnmatchedPayment(supabase, {
      userEmail: email,
      stripePaymentIntentId,
      amountPence: 0,
      currency: 'gbp',
      status: 'unmatched',
    })
    await holdForSignup(supabase, {
      email,
      payment_ref: paymentRef,
      price_id: priceId,
      tier: config.tier,
      tokens: config.tokens,
      course_ids: await resolveCourseIds(supabase, courseId),
      event_id: eventId,
    });
    return;
  }

  const userId = profile.id;

  // 2️⃣ Award the tokens. award_tokens() logs the row and adds the coins in one
  // step, and pays nothing if this paymentRef has been paid before.
  const { data: award, error: awardError } = await supabase.rpc('award_tokens', {
    p_user_id: userId,
    p_amount: config.tokens,
    p_reason: `💰 ${config.tier} tier purchase — Stripe price ${priceId}`,
    p_stripe_payment_intent_id: paymentRef,
    p_source_id: eventId,
  });

  if (awardError) console.error('❌ Failed to award tokens:', awardError);

  // A repeat message must not bring back a plan or course that was refunded since.
  const isNewPayment = Boolean(awardError) || award?.awarded === true;

  // 3️⃣ Set the plan, unless the buyer already has a bigger one
  const currentRank = profile.subscription_status === 'active' ? planRank(profile.subscription_tier) : 0;
  if (isNewPayment && config.tokens >= currentRank) {
    const { error: updateError } = await supabase
      .from('users')
      .update({ subscription_tier: config.tier, subscription_status: 'active' })
      .eq('id', userId);
    if (updateError) console.error('❌ Failed to update user:', updateError);
  }

  // 4️⃣ Enroll the buyer
  await enrollUser(supabase, userId, courseId, isNewPayment);

  const coins = awardError ? '⚠️ No BROski$ added' : award?.awarded ? `✅ Awarded ${config.tokens} BROski$` : '↩️ Already paid, no extra BROski$';
  console.log(`${coins} to ${email} | Tier: ${config.tier} | Modules: ${config.modules.join(', ')}`);
}

// =============================================================
// CANCEL: Drop to the best plan the buyer still pays for or owns
// =============================================================
async function endMonthlyPlan(
  supabase: ReturnType<typeof createClient>,
  stripe: Stripe,
  email: string
) {
  const { data: profile, error } = await supabase
    .from('users')
    .select('id')
    .eq('email', email.toLowerCase())
    .single();

  if (error || !profile) {
    console.error('❌ Cancel: user not found for email:', email);
    return;
  }

  // Throwing gives Stripe a 500, so it sends the message again later.
  const { data: history, error: historyError } = await supabase
    .from('token_transactions')
    .select('reason')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false });
  if (historyError) throw new Error(`Failed to read past purchases: ${historyError.message}`);

  // One-off plans bought since the last refund
  const prices: string[] = [];
  for (const { reason } of history ?? []) {
    if (reason.includes('Access revoked')) break;
    const price = reason.match(/Stripe price (price_\w+)/)?.[1];
    if (price && !MONTHLY_PRICES.has(price)) prices.push(price);
  }

  // Subscriptions still running. Each checkout can make a new Stripe customer.
  const customers = await stripe.customers.list({ email, limit: 100 });
  for (const customer of customers.data) {
    const active = await stripe.subscriptions.list({ customer: customer.id, status: 'active' });
    for (const subscription of active.data) prices.push(subscription.items.data[0]?.price.id);
  }

  const best = prices
    .map((price) => PRICE_TO_TIER[price])
    .filter(Boolean)
    .sort((a, b) => b.tokens - a.tokens)[0];

  const { error: updateError } = await supabase
    .from('users')
    .update({ subscription_tier: best?.tier ?? null, subscription_status: best ? 'active' : 'cancelled' })
    .eq('id', profile.id);
  if (updateError) throw new Error(`Failed to end plan: ${updateError.message}`);

  console.log(`👋 Monthly plan ended for ${email} | Plan now: ${best?.tier ?? 'none'}`);
}

// =============================================================
// REVOKE: End the plan and set enrollments.status = revoked on refund/dispute
// =============================================================
async function revokeAccess(
  supabase: ReturnType<typeof createClient>,
  email: string,
  eventType: string,
  eventId: string
) {
  const { data: profile, error } = await supabase
    .from('users')
    .select('id')
    .eq('email', email.toLowerCase())
    .single();

  if (error || !profile) {
    console.error('❌ Revoke: user not found for email:', email);
    return;
  }

  const { error: revokeError } = await supabase
    .from('enrollments')
    .update({ status: 'revoked' })
    .eq('user_id', profile.id)
    .eq('status', 'active');

  if (revokeError) {
    console.error('❌ Failed to revoke enrollments:', revokeError);
    return;
  }

  const { error: planError } = await supabase
    .from('users')
    .update({ subscription_tier: null, subscription_status: 'refunded' })
    .eq('id', profile.id);
  if (planError) console.error('❌ Failed to end plan:', planError);

  // Log the revoke
  await supabase.from('token_transactions').insert({
    user_id: profile.id,
    amount: 0,
    reason: `🚫 Access revoked — ${eventType}`,
    source_id: eventId,
    created_at: new Date().toISOString(),
  });

  console.log(`🚫 Revoked access for ${email} | Reason: ${eventType}`);
}

// =============================================================
// Enrollment — the single trusted grant path (post payment-verify)
// =============================================================
async function enrollUser(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  courseId: string | null,
  /** Give back a course that was revoked by an earlier refund. */
  restoreRevoked: boolean
) {
  const ids = await resolveCourseIds(supabase, courseId);
  if (ids.length === 0) return;

  let inserted = 0
  for (const cid of ids) {
    const { data: existing } = await supabase
      .from('enrollments')
      .select('id, status')
      .eq('user_id', userId)
      .eq('course_id', cid)
      .maybeSingle()

    if (existing) {
      if (restoreRevoked && existing.status === 'revoked') {
        const { error } = await supabase.from('enrollments').update({ status: 'active' }).eq('id', existing.id)
        if (error) console.error('❌ Failed to restore enrollment:', error)
      }
      continue
    }

    const { error } = await supabase.from('enrollments').insert({
      user_id: userId,
      course_id: cid,
      progress_percentage: 0,
      status: 'active',
    })
    if (error) console.error('❌ Failed to insert enrollment:', error)
    else inserted += 1
  }

  if (inserted > 0) console.log(`✅ Enrolled user ${userId} in ${inserted} course(s)`)
}

// Verified single-course purchase with no tier mapping in PRICE_TO_TIER
async function enrollVerifiedBuyer(
  supabase: ReturnType<typeof createClient>,
  email: string,
  courseId: string,
  eventId: string,
  paymentRef: string
) {
  const { data: profile, error } = await supabase
    .from('users')
    .select('id')
    .eq('email', email.toLowerCase())
    .single();

  if (error || !profile) {
    console.error('❌ User not found for email:', email);
    await holdForSignup(supabase, { email, payment_ref: paymentRef, course_ids: [courseId], event_id: eventId });
    return;
  }

  await enrollUser(supabase, profile.id, courseId, true);
}

// =============================================================
// PAID BEFORE SIGNING UP: keep the purchase until the account exists
// =============================================================
async function holdForSignup(
  supabase: ReturnType<typeof createClient>,
  purchase: {
    email: string
    payment_ref: string
    price_id?: string
    tier?: string
    tokens?: number
    course_ids: string[]
    event_id: string
  }
) {
  const email = purchase.email.toLowerCase();
  // A repeat message about the same payment changes nothing, even after a refund.
  const { error } = await supabase
    .from('pending_purchases')
    .upsert({ ...purchase, email }, { onConflict: 'payment_ref', ignoreDuplicates: true });
  // Throwing gives Stripe a 500, so it sends the message again later.
  if (error) throw new Error(`Failed to hold a purchase: ${error.message}`);

  // The account may have been made while this ran.
  const { error: claimError } = await supabase.rpc('claim_pending_purchases', { p_email: email });
  if (claimError) throw new Error(`Failed to hand over a held purchase: ${claimError.message}`);
  console.log(`⏳ Purchase held until sign-up | Event: ${purchase.event_id}`);
}

/** Change purchases still waiting for this email to sign up. */
async function updateHeld(
  supabase: ReturnType<typeof createClient>,
  email: string,
  changes: { status: 'refunded' } | { tier: null },
  priceId?: string
) {
  let query = supabase.from('pending_purchases').update(changes).eq('email', email.toLowerCase()).eq('status', 'waiting');
  if (priceId) query = query.eq('price_id', priceId);
  const { error } = await query;
  if (error) throw new Error(`Failed to update a held purchase: ${error.message}`);
}

async function logUnmatchedPayment(
  supabase: ReturnType<typeof createClient>,
  input: {
    userEmail: string | null
    /** A real Stripe PaymentIntent (or Checkout Session as a fallback) ID —
     *  not an event ID. payments.stripe_payment_intent_id is UNIQUE and
     *  named for what it holds; callers must pass the real identifier, not
     *  event.id, or dedup + any future cross-reference against Stripe's own
     *  PaymentIntent list silently breaks. */
    stripePaymentIntentId: string
    amountPence: number
    currency: string
    status: string
  }
) {
  const { error } = await supabase.from('payments').insert({
    user_id: null,
    user_email: input.userEmail,
    // payments.amount is pound-denominated (see Admin.tsx's £-formatted
    // display and totalRevenue sum) — Stripe's amounts are pence, so this
    // must convert, not pass the pence value straight through.
    amount: input.amountPence / 100,
    currency: input.currency,
    stripe_payment_intent_id: input.stripePaymentIntentId,
    status: input.status,
    created_at: new Date().toISOString(),
  })
  if (error && (error as any).code !== '23505') {
    console.error('❌ Failed to log unmatched payment:', error)
  }
}
