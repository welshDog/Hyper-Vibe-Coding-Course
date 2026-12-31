// Runs the real webhook (index.ts) under Node, with Stripe and the database faked.
// Run: node --test supabase/functions/stripe-webhook/webhook.test.mjs
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BUILDER_MONTHLY = 'price_1TbUjT2LoEeIEPVECfWtHePf'; // 800 coins
const STARTER = 'price_1TbUiz2LoEeIEPVE51tuHofX'; // 100 coins
const BUILDER_ONCE = 'price_1TbUjN2LoEeIEPVEEyy4FxrL'; // 800 coins

const stubs = {
  'https://deno.land/': 'export const serve = (handler) => { globalThis.fake.handler = handler; };',
  'https://esm.sh/@supabase/': 'export const createClient = () => globalThis.fake.db;',
  'https://esm.sh/stripe': `export default class Stripe {
    static createSubtleCryptoProvider() {}
    static createFetchHttpClient() {}
    webhooks = { constructEventAsync: async (body) => JSON.parse(body) };
    checkout = { sessions: { listLineItems: async (id) => globalThis.fake.lineItems(id) } };
    customers = {
      retrieve: async (id) => ({ id, email: 'buyer@example.com' }),
      list: async () => ({ data: globalThis.fake.subscriptions.map((s) => ({ id: s.customer })) }),
    };
    subscriptions = {
      list: async ({ customer }) => ({ data: globalThis.fake.subscriptions.filter((s) => s.customer === customer) }),
    };
  }`,
};
registerHooks({
  resolve: (specifier, context, next) =>
    specifier.startsWith('https://') ? { url: specifier, format: 'module', shortCircuit: true } : next(specifier, context),
  load(url, context, next) {
    const stub = Object.keys(stubs).find((prefix) => url.startsWith(prefix));
    if (stub) return { format: 'module', source: stubs[stub], shortCircuit: true };
    if (url.endsWith('/stripe-webhook/index.ts')) {
      return { format: 'module', source: stripTypeScriptTypes(readFileSync(fileURLToPath(url), 'utf8')), shortCircuit: true };
    }
    return next(url, context);
  },
});

globalThis.Deno = {
  env: {
    get: (name) =>
      ({ STRIPE_SECRET_KEY_TEST: 'sk_test_x', STRIPE_WEBHOOK_SECRET_TEST: 'whsec_x', SUPABASE_SECRET_KEY: 'sb_x' })[name],
  },
};

// A small in-memory database with the live rules that matter here: one coin row
// per stripe_payment_intent_id, and one per (user_id, reason, source_id).
function fakeDb() {
  const tables = {
    users: [{ id: 'u1', email: 'buyer@example.com', broski_tokens: 0 }],
    courses: [{ id: 'c1', is_active: true, lessons: [{ id: 'l1' }] }],
    enrollments: [],
    token_transactions: [],
    payments: [],
    pending_purchases: [],
  };
  const add = (table, row) => {
    const clash =
      table === 'token_transactions' &&
      tables[table].some(
        (r) =>
          (row.stripe_payment_intent_id && r.stripe_payment_intent_id === row.stripe_payment_intent_id) ||
          (row.source_id && r.source_id === row.source_id && r.user_id === row.user_id && r.reason === row.reason),
      );
    if (clash) return { code: '23505', message: 'duplicate key value' };
    tables[table].push({ id: `row-${tables[table].length + 1}`, ...row });
    return null;
  };
  const claims = [];
  return {
    tables,
    claims,
    from(table) {
      let filters = [];
      let change = null;
      let newestFirst = false;
      const rows = () => tables[table].filter((r) => filters.every(([c, v]) => r[c] === v));
      const query = {
        select: () => query,
        eq: (c, v) => (filters.push([c, v]), query),
        order: () => ((newestFirst = true), query), // rows are added oldest first
        update: (values) => ((change = values), query),
        insert: async (row) => ({ error: add(table, row) }),
        upsert: async (row, { onConflict }) => {
          if (!tables[table].some((r) => r[onConflict] === row[onConflict])) add(table, { status: 'waiting', ...row });
          return { error: null };
        },
        single: async () => (rows()[0] ? { data: { ...rows()[0] }, error: null } : { data: null, error: { message: 'no rows' } }),
        maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
        then(resolve) {
          if (change) rows().forEach((r) => Object.assign(r, change));
          resolve({ data: newestFirst ? rows().reverse() : rows(), error: null });
        },
      };
      return query;
    },
    async rpc(name, p) {
      if (name === 'claim_pending_purchases') {
        claims.push(p.p_email); // the real one is checked in supabase/tests/pay_before_signup.sql
        return { data: 0, error: null };
      }
      assert.equal(name, 'award_tokens');
      const error = add('token_transactions', {
        user_id: p.p_user_id,
        amount: p.p_amount,
        reason: p.p_reason,
        stripe_payment_intent_id: p.p_stripe_payment_intent_id ?? null,
        source_id: p.p_source_id ?? null,
      });
      const user = tables.users.find((u) => u.id === p.p_user_id);
      if (!error) user.broski_tokens += p.p_amount;
      return { data: { awarded: !error, new_balance: user.broski_tokens }, error: null };
    },
  };
}

globalThis.fake = {};
await import('./index.ts');

let boughtPrice;
beforeEach(() => {
  fake.db = fakeDb();
  fake.subscriptions = []; // subscriptions still active in Stripe
  fake.lineItems = () => ({ data: [{ price: { id: boughtPrice } }] });
});

const send = async (id, type, object) => {
  const response = await fake.handler(
    new Request('https://example.com', {
      method: 'POST',
      headers: { 'stripe-signature': 'x' },
      body: JSON.stringify({ id, type, livemode: false, data: { object } }),
    }),
  );
  assert.equal(response.status, 200, await response.text());
};
const buyer = () => fake.db.tables.users[0];

const monthlyCheckout = () =>
  send('evt_checkout', 'checkout.session.completed', {
    id: 'cs_1', mode: 'subscription', customer_details: { email: 'buyer@example.com' },
    payment_intent: null, invoice: 'in_1', subscription: 'sub_1',
  });
const monthlyInvoice = (n) =>
  send(`evt_invoice_${n}`, 'invoice.payment_succeeded', {
    id: `in_${n}`, customer_email: 'buyer@example.com', payment_intent: `pi_${n}`,
    // Layout of a real invoice from the live endpoint (API 2026-03-25.dahlia).
    lines: { data: [{ pricing: { type: 'price_details', price_details: { price: BUILDER_MONTHLY } } }] },
  });

test('first month of a monthly plan pays its coins once', async () => {
  boughtPrice = BUILDER_MONTHLY;
  await monthlyCheckout();
  await monthlyInvoice(1);
  assert.equal(buyer().broski_tokens, 800);
});

test('it still pays once when the invoice message arrives first', async () => {
  boughtPrice = BUILDER_MONTHLY;
  await monthlyInvoice(1);
  await monthlyCheckout();
  assert.equal(buyer().broski_tokens, 800);
});

test('it still pays once when both messages arrive together', async () => {
  boughtPrice = BUILDER_MONTHLY;
  await Promise.all([monthlyCheckout(), monthlyInvoice(1)]);
  assert.equal(buyer().broski_tokens, 800);
  assert.equal(fake.db.tables.token_transactions.length, 1);
});

test('the next month still pays its own coins', async () => {
  boughtPrice = BUILDER_MONTHLY;
  await monthlyCheckout();
  await monthlyInvoice(1);
  await monthlyInvoice(2);
  assert.equal(buyer().broski_tokens, 1600);
});

test('a one-off plan pays once, even when the payment message names the price too', async () => {
  boughtPrice = STARTER;
  await send('evt_a', 'checkout.session.completed', {
    id: 'cs_2', mode: 'payment', customer_details: { email: 'buyer@example.com' }, payment_intent: 'pi_9', invoice: null,
  });
  await send('evt_b', 'payment_intent.succeeded', {
    id: 'pi_9', receipt_email: 'buyer@example.com', metadata: { price_id: STARTER },
  });
  assert.equal(buyer().broski_tokens, 100);
});

test('Stripe resending the same message changes nothing', async () => {
  boughtPrice = STARTER;
  const checkout = { id: 'cs_3', mode: 'payment', customer_details: { email: 'buyer@example.com' }, payment_intent: 'pi_3' };
  await send('evt_same', 'checkout.session.completed', checkout);
  await send('evt_same', 'checkout.session.completed', checkout);
  assert.equal(buyer().broski_tokens, 100);
});

test('a buyer gets the plan level and the course as well as the coins', async () => {
  boughtPrice = BUILDER_MONTHLY;
  await monthlyCheckout();
  assert.equal(buyer().subscription_tier, 'builder');
  assert.equal(buyer().subscription_status, 'active');
  assert.deepEqual(fake.db.tables.enrollments.map((e) => e.course_id), ['c1']);
});

test('if adding the coins fails, the buyer still gets the course', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  fake.db.rpc = async () => ({ data: null, error: { message: 'down' } });
  boughtPrice = STARTER;
  await send('evt_c', 'checkout.session.completed', {
    id: 'cs_4', mode: 'payment', customer_details: { email: 'buyer@example.com' }, payment_intent: 'pi_4',
  });
  assert.equal(log.mock.callCount(), 1);
  assert.equal(fake.db.tables.enrollments.length, 1);
});

let paymentNumber = 0;
const buyOnce = (price) => {
  boughtPrice = price;
  paymentNumber += 1;
  return send(`evt_once_${paymentNumber}`, 'checkout.session.completed', {
    id: `cs_once_${paymentNumber}`, mode: 'payment', customer_details: { email: 'buyer@example.com' },
    payment_intent: `pi_once_${paymentNumber}`,
  });
};
const buyMonthly = () => ((boughtPrice = BUILDER_MONTHLY), monthlyCheckout());
const cancelMonthly = () =>
  send('evt_cancel', 'customer.subscription.deleted', {
    id: 'sub_1', customer: 'cus_1', items: { data: [{ price: { id: BUILDER_MONTHLY } }] },
  });
const refund = () =>
  send('evt_refund', 'charge.refunded', { id: 'ch_1', billing_details: { email: 'buyer@example.com' } });
const plan = () => [buyer().subscription_tier, buyer().subscription_status];

test('an invoice in the older layout still pays', async () => {
  await send('evt_old', 'invoice.payment_succeeded', {
    id: 'in_old', customer_email: 'buyer@example.com', lines: { data: [{ price: { id: BUILDER_MONTHLY } }] },
  });
  assert.equal(buyer().broski_tokens, 800);
});

test('cancelling a monthly plan ends it, and keeps the coins and course', async () => {
  await buyMonthly();
  await cancelMonthly();
  assert.deepEqual(plan(), [null, 'cancelled']);
  assert.equal(buyer().broski_tokens, 800);
  assert.equal(fake.db.tables.enrollments[0].status, 'active');
});

test('cancelling monthly goes back to a one-off plan the buyer owns', async () => {
  await buyOnce(STARTER);
  await buyMonthly();
  await cancelMonthly();
  assert.deepEqual(plan(), ['starter', 'active']);
});

test('cancelling monthly keeps the level when the buyer owns it outright', async () => {
  await buyOnce(BUILDER_ONCE);
  await buyMonthly();
  await cancelMonthly();
  assert.deepEqual(plan(), ['builder', 'active']);
});

test('cancelling an old subscription keeps the level of one still running', async () => {
  await buyMonthly();
  fake.subscriptions = [{ customer: 'cus_2', items: { data: [{ price: { id: BUILDER_MONTHLY } }] } }];
  await cancelMonthly();
  assert.deepEqual(plan(), ['builder', 'active']);
});

test('a refunded one-off plan does not come back on cancelling', async () => {
  await buyOnce(STARTER);
  await refund();
  await buyMonthly();
  await cancelMonthly();
  assert.deepEqual(plan(), [null, 'cancelled']);
});

test('a refund ends the plan as well as the course', async () => {
  await buyOnce(BUILDER_ONCE);
  await refund();
  assert.deepEqual(plan(), [null, 'refunded']);
  assert.equal(fake.db.tables.enrollments[0].status, 'revoked');
});

test('buying again after a refund gives the plan and the course back', async () => {
  await buyOnce(BUILDER_ONCE);
  await refund();
  await buyOnce(STARTER);
  assert.deepEqual(plan(), ['starter', 'active']);
  assert.equal(fake.db.tables.enrollments[0].status, 'active');
});

test('a late second message about a refunded payment gives nothing back', async () => {
  await buyMonthly();
  await refund();
  await monthlyInvoice(1);
  assert.deepEqual(plan(), [null, 'refunded']);
  assert.equal(fake.db.tables.enrollments[0].status, 'revoked');
});

test('buying a smaller plan keeps the bigger one, and a bigger one upgrades', async () => {
  await buyOnce(STARTER);
  await buyOnce(BUILDER_ONCE);
  assert.deepEqual(plan(), ['builder', 'active']);
  await buyOnce(STARTER);
  assert.deepEqual(plan(), ['builder', 'active']);
  assert.equal(buyer().broski_tokens, 1000);
});

// Paid before signing up: no account for this email yet.
const paysFirst = (id, price, email = 'New.Student@Example.com') => {
  boughtPrice = price;
  return send(`evt_${id}`, 'checkout.session.completed', {
    id: `cs_${id}`, mode: 'payment', customer_details: { email }, payment_intent: `pi_${id}`,
  });
};
const held = () => fake.db.tables.pending_purchases;
const quiet = (t) => t.mock.method(console, 'error', () => {});

test('paying before signing up keeps the purchase, once, with a lowercase email', async (t) => {
  quiet(t);
  await paysFirst('new', BUILDER_ONCE);
  await paysFirst('new', BUILDER_ONCE);
  assert.equal(held().length, 1);
  const { email, payment_ref, price_id, tier, tokens, course_ids, status } = held()[0];
  assert.deepEqual(
    { email, payment_ref, price_id, tier, tokens, course_ids, status },
    { email: 'new.student@example.com', payment_ref: 'pi_new', price_id: BUILDER_ONCE, tier: 'builder', tokens: 800, course_ids: ['c1'], status: 'waiting' },
  );
  assert.equal(fake.db.claims[0], 'new.student@example.com');
  assert.equal(buyer().broski_tokens, 0);
});

test('a buyer with an account is never held, even if Stripe has capitals in the email', async () => {
  await paysFirst('caps', STARTER, 'Buyer@Example.com');
  assert.equal(held().length, 0);
  assert.equal(buyer().broski_tokens, 100);
});

test('a refund before signing up cancels the held purchase, and a repeat cannot bring it back', async (t) => {
  quiet(t);
  await paysFirst('back', STARTER);
  await send('evt_r', 'charge.refunded', { id: 'ch_2', billing_details: { email: 'New.Student@example.com' } });
  await paysFirst('back', STARTER);
  assert.deepEqual(held().map((h) => h.status), ['refunded']);
});

test('cancelling monthly before signing up keeps the coins but not the plan', async (t) => {
  quiet(t);
  fake.db.tables.users[0].email = 'someone.else@example.com'; // so buyer@example.com has no account
  await buyMonthly();
  await cancelMonthly();
  assert.deepEqual([held()[0].tier, held()[0].tokens, held()[0].status], [null, 800, 'waiting']);
});

test('one course bought before signing up is held too', async (t) => {
  quiet(t);
  boughtPrice = 'price_not_a_plan';
  await send('evt_course', 'checkout.session.completed', {
    id: 'cs_c', mode: 'payment', customer_details: { email: 'new@example.com' }, payment_intent: 'pi_c', client_reference_id: 'c1',
  });
  assert.deepEqual([held()[0].course_ids, held()[0].tier], [['c1'], undefined]);
});

test('if holding it fails, Stripe is told to try again', async (t) => {
  quiet(t);
  const from = fake.db.from;
  fake.db.from = (table) =>
    table === 'pending_purchases' ? { upsert: async () => ({ error: { message: 'down' } }) } : from(table);
  await assert.rejects(paysFirst('down', STARTER), /Failed to hold a purchase/);
});
