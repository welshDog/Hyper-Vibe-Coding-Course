// Runs the real pet chat function under Node, with the database and the AI faked.
// Run: node --test supabase/functions/pet-mentor-chat/limit.test.mjs
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve: (specifier, context, next) =>
    specifier.startsWith('jsr:') ? { url: specifier, format: 'module', shortCircuit: true } : next(specifier, context),
  load(url, context, next) {
    if (url.startsWith('jsr:')) return { format: 'module', source: 'export const createClient = () => globalThis.fake.db;', shortCircuit: true };
    if (url.includes('/pet-mentor-chat/') && url.endsWith('.ts')) {
      return { format: 'module', source: stripTypeScriptTypes(readFileSync(fileURLToPath(url), 'utf8'), { mode: 'transform' }), shortCircuit: true };
    }
    return next(url, context);
  },
});

let handler;
let count; // what the database answers
let sent; // what the AI was sent
globalThis.Deno = { env: { get: (name) => ({ ANTHROPIC_API_KEY: 'x' })[name] }, serve: (fn) => { handler = fn; } };
globalThis.fake = { db: { auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, rpc: async () => count } };
globalThis.fetch = async (_url, options) => {
  sent.push(JSON.parse(options.body));
  return Response.json({ content: [{ text: 'Woof, from the AI' }] });
};
await import('./index.ts');
console.error = () => {};
beforeEach(() => { sent = []; });

const chat = async (extra = {}) => {
  const reply = await handler(new Request('https://x', {
    method: 'POST', headers: { Authorization: 'Bearer x' },
    body: JSON.stringify({ message: 'help', species_id: 'power_pup', xp: 1, ...extra }),
  }));
  return { status: reply.status, ...(await reply.json()) };
};

test('under the limit, the AI answers', async () => {
  count = { data: true, error: null };
  assert.equal((await chat()).response, 'Woof, from the AI');
  assert.equal(sent.length, 1);
});

test('over the limit, a kind reply and no AI call', async () => {
  count = { data: false, error: null };
  const reply = await chat();
  assert.equal(reply.status, 200);
  assert.match(reply.response, /back tomorrow/);
  assert.equal(sent.length, 0);
});

test('if the message cannot be counted, no AI call is made', async () => {
  count = { data: null, error: { message: 'down' } };
  const reply = await chat();
  assert.equal(reply.status, 200);
  assert.ok(reply.response.length > 0);
  assert.equal(sent.length, 0);
});

test('huge old messages and lesson names are cut down', async () => {
  count = { data: true, error: null };
  await chat({ module: 'm'.repeat(50_000), history: [{ role: 'user', content: 'h'.repeat(50_000) }, { role: 'assistant', content: 'ok' }] });
  assert.ok(JSON.stringify(sent[0]).length < 10_000);
});
