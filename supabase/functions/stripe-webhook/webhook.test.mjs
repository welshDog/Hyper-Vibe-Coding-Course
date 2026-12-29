// Runs the real webhook (index.ts) under Node, with Stripe and the database faked.
// Run: node --test supabase/functions/stripe-webhook/webhook.test.mjs
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BUILDER_MONTHLY = 'price_1TbUjT2LoEeIEPVECfWtHePf'; // 800 coins
const STARTER = 'price_1TbUiz2LoEeIEPVE51tuHofX'; // 100 coins

const stubs = {
  'https://deno.land/': 'export const serve = (handler) => { globalThis.fake.handler = handler; };',
  'https://esm.sh/@supabase/': 'export const createClient = () => globalThis.fake.db;',
  'https://esm.sh/stripe': `export default class Stripe {
    static createSubtleCryptoProvider() {}
    static createFetchHttpClient() {}
    webhooks = { constructEventAsync: async (body) => JSON.parse(body) };
    checkout = { sessions: { listLineItems: async (id) => globalThis.fake.lineItems(id) } };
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
  return {
    tables,
    from(table) {
      let filters = [];
      let change = null;
      const rows = () => tables[table].filter((r) => filters.every(([c, v]) => r[c] === v));
      const query = {
        select: () => query,
        eq: (c, v) => (filters.push([c, v]), query),
        update: (values) => ((change = values), query),
        insert: async (row) => ({ error: add(table, row) }),
        single: async () => (rows()[0] ? { data: { ...rows()[0] }, error: null } : { data: null, error: { message: 'no rows' } }),
        maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
        then(resolve) {
          if (change) rows().forEach((r) => Object.assign(r, change));
          resolve({ data: rows(), error: null });
        },
      };
      return query;
    },
    async rpc(name, p) {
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
    lines: { data: [{ price: { id: BUILDER_MONTHLY } }] },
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
