import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, purge, type Config, type Store } from '../leads-worker/src/app.ts';
import { checkLead, cleanPage, corsFor, csvCell, type Lead, type Status } from '../leads-worker/src/lib.ts';

const ORIGIN = 'https://www.suggestionsblog.co.uk';
const TOKEN = 'x'.repeat(40);
const cfg: Config = { ALLOWED_ORIGINS: `${ORIGIN},https://suggestionsblog.co.uk`, RATE_LIMIT_PER_HOUR: '3', ADMIN_TOKEN: TOKEN, TURNSTILE_SECRET: 'secret' };

function memStore() {
  const leads = new Map<string, Lead>();
  const rate = new Map<string, number>();
  const audit: string[] = [];
  const store: Store = {
    async salt() { return 'salt'; },
    async hit(h, k) { const n = (rate.get(h + k) ?? 0) + 1; rate.set(h + k, n); return n; },
    async insert(l) { leads.set(l.id, l); },
    async list(s: Status | null) { return [...leads.values()].filter((l) => !s || l.status === s); },
    async setStatus(id, s, now) { const l = leads.get(id); if (!l) return false; l.status = s; l.updated = now; return true; },
    async remove(id) { return leads.delete(id); },
    async audit(a, id) { audit.push(`${a}:${id ?? ''}`); },
    async purge(cutoff) { for (const [id, l] of leads) if ((l.last_contact ?? l.created) < cutoff) leads.delete(id); },
  };
  return { store, leads, audit };
}

let n = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
const okTurnstile = (async () => new Response(JSON.stringify({ success: true }))) as unknown as typeof fetch;
const badTurnstile = (async () => new Response(JSON.stringify({ success: false }))) as unknown as typeof fetch;

const good = { name: 'Ada Lovelace', email: 'Ada@Example.co.uk', company: 'Engines Ltd', service: 'automation-assessment', budget: '500-2000', description: 'We copy invoices into a spreadsheet every week and want to automate it.', timeline: '1-3-months', contact: 'email', page: '/services/automation-assessment/?utm=x', elapsed: '9000', 'cf-turnstile-response': 'tok' };
const post = (body: Record<string, string>, headers: Record<string, string> = {}) =>
  new Request('https://leads.example/leads', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.9', ...headers }, body: JSON.stringify(body) });

test('a valid lead is stored without IP, with a clean page path and lower-case email', async () => {
  const m = memStore();
  const res = await handle(post(good), cfg, { store: m.store, uuid, fetch: okTurnstile });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  const [l] = m.leads.values();
  assert.equal(l.email, 'ada@example.co.uk');
  assert.equal(l.page, '/services/automation-assessment/');
  assert.equal(l.status, 'new');
  assert.equal(l.site, 'www.suggestionsblog.co.uk');
  assert.equal(l.marketing_consent, 0);
  assert.ok(!JSON.stringify(l).includes('203.0.113.9'));
});

test('multipart form posts (what the site form sends) are accepted', async () => {
  const m = memStore();
  const fd = new FormData();
  for (const [k, v] of Object.entries({ ...good, marketing: 'yes' })) fd.append(k, v);
  const req = new Request('https://leads.example/leads', { method: 'POST', headers: { Origin: ORIGIN }, body: fd });
  const res = await handle(req, cfg, { store: m.store, uuid, fetch: okTurnstile });
  assert.equal(res.status, 200);
  assert.equal([...m.leads.values()][0].marketing_consent, 1);
});

test('unknown or missing origin is refused', async () => {
  const m = memStore();
  assert.equal((await handle(post(good, { Origin: 'https://evil.example' }), cfg, { store: m.store, fetch: okTurnstile })).status, 403);
  const noOrigin = new Request('https://leads.example/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(good) });
  assert.equal((await handle(noOrigin, cfg, { store: m.store, fetch: okTurnstile })).status, 403);
  assert.equal(m.leads.size, 0);
});

test('server-side validation returns field errors', async () => {
  const m = memStore();
  const res = await handle(post({ ...good, email: 'nope', budget: 'lots', timeline: 'never' }), cfg, { store: m.store, fetch: okTurnstile });
  assert.equal(res.status, 422);
  const body = (await res.json()) as { errors: Record<string, string> };
  assert.ok(body.errors.email && body.errors.budget && body.errors.timeline);
  assert.equal(m.leads.size, 0);
});

test('credentials in the message are rejected', async () => {
  const m = memStore();
  const res = await handle(post({ ...good, description: 'Our key is AKIAABCDEFGHIJKLMNOP and it does not work at all' }), cfg, { store: m.store, fetch: okTurnstile });
  assert.equal(res.status, 422);
});

test('honeypot and too-fast submissions look successful but store nothing', async () => {
  const m = memStore();
  assert.equal((await handle(post({ ...good, website: 'spam.example' }), cfg, { store: m.store, fetch: okTurnstile })).status, 200);
  assert.equal((await handle(post({ ...good, elapsed: '500' }), cfg, { store: m.store, fetch: okTurnstile })).status, 200);
  assert.equal(m.leads.size, 0);
});

test('failed or missing Turnstile is refused; no secret means refused unless dev flag', async () => {
  // A fresh store each time so the rate limit (which counts every attempt) does not interfere.
  assert.equal((await handle(post(good), cfg, { store: memStore().store, fetch: badTurnstile })).status, 400);
  assert.equal((await handle(post({ ...good, 'cf-turnstile-response': '' }), cfg, { store: memStore().store, fetch: okTurnstile })).status, 400);
  const noSecret = { ...cfg, TURNSTILE_SECRET: undefined };
  assert.equal((await handle(post(good), noSecret, { store: memStore().store })).status, 400);
  assert.equal((await handle(post(good), { ...noSecret, ALLOW_NO_TURNSTILE: 'true' }, { store: memStore().store, uuid })).status, 200);
});

test('rate limit: the fourth submission in an hour gets 429', async () => {
  const m = memStore();
  const codes = [];
  for (let i = 0; i < 4; i++) codes.push((await handle(post(good), cfg, { store: m.store, uuid, fetch: okTurnstile })).status);
  assert.deepEqual(codes, [200, 200, 200, 429]);
});

test('notification webhook gets no personal data', async () => {
  const m = memStore();
  const sent: string[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    if (String(url).includes('turnstile')) return new Response(JSON.stringify({ success: true }));
    sent.push(String(init?.body));
    return new Response('ok');
  }) as unknown as typeof fetch;
  await handle(post(good), { ...cfg, NOTIFY_WEBHOOK: 'https://hooks.example/x' }, { store: m.store, uuid, fetch: f });
  assert.equal(sent.length, 1);
  assert.ok(!/ada|lovelace|invoice/i.test(sent[0]));
});

test('admin API needs a long bearer token', async () => {
  const m = memStore();
  const get = (h: Record<string, string>) => new Request('https://leads.example/api/leads', { headers: h });
  assert.equal((await handle(get({}), cfg, { store: m.store })).status, 401);
  assert.equal((await handle(get({ Authorization: 'Bearer wrong' }), cfg, { store: m.store })).status, 401);
  assert.equal((await handle(get({ Authorization: 'Bearer short' }), { ...cfg, ADMIN_TOKEN: 'short' }, { store: m.store })).status, 401);
  assert.equal((await handle(get({ Authorization: `Bearer ${TOKEN}` }), cfg, { store: m.store })).status, 200);
  assert.deepEqual(m.audit, ['list:']);
});

test('admin can move a lead through the pipeline, export CSV safely and delete it', async () => {
  const m = memStore();
  await handle(post({ ...good, name: '=HYPERLINK("x")' }), cfg, { store: m.store, uuid, fetch: okTurnstile });
  const id = [...m.leads.keys()][0];
  const auth = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
  const set = (status: string) => handle(new Request(`https://leads.example/api/leads/${id}/status`, { method: 'POST', headers: auth, body: JSON.stringify({ status }) }), cfg, { store: m.store });
  assert.equal((await set('contacted')).status, 200);
  assert.equal(m.leads.get(id)!.status, 'contacted');
  assert.equal((await set('closed')).status, 400);
  const csv = await (await handle(new Request('https://leads.example/api/leads.csv', { headers: auth }), cfg, { store: m.store })).text();
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  assert.equal((await handle(new Request(`https://leads.example/api/leads/${id}`, { method: 'DELETE', headers: auth }), cfg, { store: m.store })).status, 200);
  assert.equal(m.leads.size, 0);
  assert.deepEqual(m.audit, [`status:${id}`, 'export:', `delete:${id}`]);
});

test('retention purge removes leads older than the configured days', async () => {
  const m = memStore();
  await handle(post(good), cfg, { store: m.store, uuid, fetch: okTurnstile, now: () => new Date('2024-01-01T00:00:00Z') });
  await handle(post(good), cfg, { store: m.store, uuid, fetch: okTurnstile, now: () => new Date('2026-12-01T00:00:00Z') });
  await purge({ ...cfg, LEAD_RETENTION_DAYS: '730' }, m.store, new Date('2026-12-15T00:00:00Z'));
  assert.equal(m.leads.size, 1);
});

test('helpers', () => {
  assert.equal(cleanPage('/a/b/?q=1#x'), '/a/b/');
  assert.equal(cleanPage('javascript:alert(1)'), null);
  assert.equal(corsFor('https://evil.example', [ORIGIN]), null);
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(checkLead({ ...good, service: '../etc' }, []).ok, false);
  assert.equal(checkLead({ ...good, service: 'other' }, ['automation-assessment']).ok, false);
});
