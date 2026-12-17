import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, purge, type Config, type Store } from '../leads-worker/src/app.ts';
import { buildNotification, checkLead, cleanPage, corsFor, csvCell, normaliseStatus, type FollowUp, type Lead, type Note, type OutgoingEmail, type Status } from '../leads-worker/src/lib.ts';

const ORIGIN = 'https://www.suggestionsblog.co.uk';
const TOKEN = 'x'.repeat(40);
const cfg: Config = { ALLOWED_ORIGINS: `${ORIGIN},https://suggestionsblog.co.uk`, RATE_LIMIT_PER_HOUR: '3', ADMIN_TOKEN: TOKEN, TURNSTILE_SECRET: 'secret' };

function memStore() {
  const leads = new Map<string, Lead>();
  const rate = new Map<string, number>();
  const audit: string[] = [];
  const auditRows: { ts: string; action: string; detail: string | null }[] = [];
  const notes: Note[] = [];
  const follow = new Map<string, FollowUp>();
  const row = (l: Lead) => ({ ...l, ...(follow.get(l.id) ?? {}) });
  const store: Store = {
    async salt() { return 'salt'; },
    async hit(h, k) { const n = (rate.get(h + k) ?? 0) + 1; rate.set(h + k, n); return n; },
    async insert(l) { leads.set(l.id, l); },
    async list(s: Status | null) { return [...leads.values()].filter((l) => !s || l.status === s).map(row); },
    async get(id) { const l = leads.get(id); return l ? row(l) : null; },
    async findRecent(email, since, exclude) {
      const hit = [...leads.values()].filter((l) => l.email === email && l.id !== exclude && l.created >= since).sort((a, b) => b.created.localeCompare(a.created))[0];
      return hit ? { id: hit.id, created: hit.created } : null;
    },
    async notes(id) { return notes.filter((x) => x.lead_id === id); },
    async addNote(id, kind, text, now) {
      const l = leads.get(id); if (!l) return false;
      notes.push({ id: notes.length + 1, lead_id: id, ts: now, kind, text });
      if (kind !== 'note') l.last_contact = now;
      return true;
    },
    async setFollowUp(f) { if (!leads.has(f.lead_id)) return false; follow.set(f.lead_id, f); return true; },
    async setStatus(id, s, now) { const l = leads.get(id); if (!l) return false; l.status = s; l.updated = now; return true; },
    async remove(id) { return leads.delete(id); },
    async audit(a, id, detail, now) { audit.push(`${a}:${id ?? ''}`); auditRows.push({ ts: now, action: a, detail }); },
    async problems(since) { return auditRows.filter((r) => r.ts >= since && (r.action === 'turnstile_failed' || (r.action === 'notify_email' && (r.detail?.startsWith('failed') || r.detail === 'skipped daily cap')))).reverse(); },
    async purge(cutoff) { for (const [id, l] of leads) if ((l.last_contact ?? l.created) < cutoff) leads.delete(id); },
  };
  return { store, leads, audit, notes, follow };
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
  assert.equal((await set('discovery-scheduled')).status, 200);
  assert.equal((await set('consultation-scheduled')).status, 400);
  assert.equal((await set('closed')).status, 400);
  const csv = await (await handle(new Request('https://leads.example/api/leads.csv', { headers: auth }), cfg, { store: m.store })).text();
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  assert.equal((await handle(new Request(`https://leads.example/api/leads/${id}`, { method: 'DELETE', headers: auth }), cfg, { store: m.store })).status, 200);
  assert.equal(m.leads.size, 0);
  assert.deepEqual(m.audit, [`status:${id}`, `status:${id}`, 'export:', `delete:${id}`]);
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

const auth = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const adminReq = (path: string, body?: unknown) => new Request(`https://leads.example${path}`, body === undefined ? { headers: auth } : { method: 'POST', headers: auth, body: JSON.stringify(body) });

test('email notification goes to the configured inbox with reply-to set to the enquirer', async () => {
  const m = memStore();
  const sent: OutgoingEmail[] = [];
  const email = { async send(msg: OutgoingEmail) { sent.push(msg); return { messageId: 'm1' }; } };
  const mailCfg = { ...cfg, NOTIFY_EMAIL_TO: 'owner@example.com', NOTIFY_EMAIL_FROM: 'enquiries@example.org' };
  assert.equal((await handle(post(good), mailCfg, { store: m.store, uuid, fetch: okTurnstile, email })).status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'owner@example.com');
  assert.equal(sent[0].replyTo.email, 'ada@example.co.uk');
  assert.match(sent[0].subject, /^New enquiry: .+ from Ada Lovelace \(Engines Ltd\)$/);
  assert.match(sent[0].text, /https:\/\/leads\.example\/admin\//);
  assert.ok(sent[0].text.includes('We copy invoices'));
  assert.ok(m.audit.some((a) => a.startsWith('notify_email:')));
});

test('no email without both addresses, for other sites, or when the binding is missing; failures never fail the form', async () => {
  const sent: OutgoingEmail[] = [];
  const email = { async send(msg: OutgoingEmail) { sent.push(msg); return {}; } };
  await handle(post(good), { ...cfg, NOTIFY_EMAIL_TO: 'owner@example.com' }, { store: memStore().store, uuid, fetch: okTurnstile, email });
  await handle(post(good), { ...cfg, NOTIFY_EMAIL_TO: 'owner@example.com', NOTIFY_EMAIL_FROM: 'a@example.org', NOTIFY_EMAIL_SITES: 'www.inclusiveinventions.com' }, { store: memStore().store, uuid, fetch: okTurnstile, email });
  await handle(post(good), { ...cfg, NOTIFY_EMAIL_TO: 'owner@example.com', NOTIFY_EMAIL_FROM: 'a@example.org' }, { store: memStore().store, uuid, fetch: okTurnstile });
  assert.equal(sent.length, 0);
  const m = memStore();
  const failing = { async send() { throw Object.assign(new Error('x'), { code: 'E_RECIPIENT_PLAN_RESTRICTED' }); } };
  const res = await handle(post(good), { ...cfg, NOTIFY_EMAIL_TO: 'owner@example.com', NOTIFY_EMAIL_FROM: 'a@example.org' }, { store: m.store, uuid, fetch: okTurnstile, email: failing });
  assert.equal(res.status, 200);
  assert.equal(m.leads.size, 1);
  assert.ok(m.audit.some((a) => a.startsWith('notify_email:')));
});

test('notification text cannot inject headers', () => {
  const lead = { id: 'id', created: '2026-12-17T10:00:00Z', updated: '', site: 'x', page: null, name: 'Eve\r\nBcc: a@b.c', email: 'eve@example.com', company: null, service: 'other', budget: 'unsure', timeline: null, contact_method: null, description: 'hi', marketing_consent: 0 as const, status: 'new' as const, last_contact: null };
  const mail = buildNotification(lead, { to: 'o@example.com', from: 'f@example.org', panelUrl: 'https://p/admin/', duplicateOf: null })!;
  assert.ok(!/[\r\n]/.test(mail.subject));
  assert.equal(buildNotification(lead, { to: 'not-an-email', from: 'f@example.org', panelUrl: '', duplicateOf: null }), null);
});

test('a repeat enquiry from the same email within 30 days is flagged', async () => {
  const m = memStore();
  await handle(post(good), cfg, { store: m.store, uuid, fetch: okTurnstile, now: () => new Date('2026-12-01T00:00:00Z') });
  await handle(post(good, { 'CF-Connecting-IP': '203.0.113.10' }), cfg, { store: m.store, uuid, fetch: okTurnstile, now: () => new Date('2026-12-10T00:00:00Z') });
  const [first, second] = [...m.leads.keys()];
  assert.equal(m.follow.get(second)?.duplicate_of, first);
  assert.equal(m.follow.get(first), undefined);
});

test('admin can view a lead, log communication and set a follow-up', async () => {
  const m = memStore();
  await handle(post(good), cfg, { store: m.store, uuid, fetch: okTurnstile });
  const id = [...m.leads.keys()][0];
  const now = () => new Date('2026-12-17T12:00:00Z');
  assert.equal((await handle(adminReq(`/api/leads/${id}/notes`, { kind: 'email', text: 'Sent times for a call' }), cfg, { store: m.store, now })).status, 200);
  assert.equal(m.leads.get(id)!.last_contact, '2026-12-17T12:00:00.000Z');
  assert.equal((await handle(adminReq(`/api/leads/${id}/notes`, { kind: 'fax', text: 'x' }), cfg, { store: m.store })).status, 400);
  assert.equal((await handle(adminReq(`/api/leads/${id}/notes`, { kind: 'note', text: '' }), cfg, { store: m.store })).status, 400);
  assert.equal((await handle(adminReq(`/api/leads/${id}/followup`, { owner: 'Owner', next_action: 'Call', next_action_due: '17/12/2026' }), cfg, { store: m.store })).status, 400);
  assert.equal((await handle(adminReq(`/api/leads/${id}/followup`, { owner: 'Owner', next_action: 'Call', next_action_due: '2026-12-19' }), cfg, { store: m.store })).status, 200);
  const res = await handle(adminReq(`/api/leads/${id}`), cfg, { store: m.store });
  const body = await res.json() as { lead: { next_action_due: string; owner: string }; notes: Note[] };
  assert.equal(body.lead.next_action_due, '2026-12-19');
  assert.equal(body.notes.length, 1);
  assert.equal((await handle(adminReq('/api/leads/00000000-0000-4000-8000-999999999999'), cfg, { store: m.store })).status, 404);
  assert.ok(m.audit.includes(`view:${id}`));
});

test('the panel is served with a strict CSP and holds no data', async () => {
  const panel = { html: '<!doctype html><title>Enquiries inbox</title>', js: 'x', css: 'y' };
  const res = await handle(new Request('https://leads.example/admin/'), cfg, { store: memStore().store, panel });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('Content-Security-Policy') ?? '', /script-src 'self'/);
  assert.equal((await handle(new Request('https://leads.example/admin/app.js'), cfg, { store: memStore().store, panel })).headers.get('Content-Type'), 'text/javascript; charset=utf-8');
  assert.equal((await handle(new Request('https://leads.example/'), cfg, { store: memStore().store, panel })).status, 302);
  assert.equal((await handle(new Request('https://leads.example/admin/'), cfg, { store: memStore().store })).status, 404);
});

test('legacy status names are mapped onto the pipeline', () => {
  assert.equal(normaliseStatus('consultation-scheduled'), 'discovery-scheduled');
  assert.equal(normaliseStatus('won'), 'won');
});

test('a second Turnstile secret is tried when the first does not match, and failures are logged with their codes', async () => {
  const seen: string[] = [];
  const siteverify = (codesFor: Record<string, string[]>) => (async (_url: string, init?: RequestInit) => {
    const secret = new URLSearchParams(String(init?.body)).get('secret')!;
    seen.push(secret);
    const codes = codesFor[secret];
    return new Response(JSON.stringify(codes ? { success: false, 'error-codes': codes } : { success: true }));
  }) as unknown as typeof fetch;
  const two = { ...cfg, TURNSTILE_SECRET: 'blog', TURNSTILE_SECRET_2: 'inclusive' };
  const m = memStore();
  assert.equal((await handle(post(good), two, { store: m.store, uuid, fetch: siteverify({ blog: ['invalid-input-response'] }) })).status, 200);
  assert.deepEqual(seen, ['blog', 'inclusive']);
  assert.equal(m.leads.size, 1);

  seen.length = 0;
  const m2 = memStore();
  const now = () => new Date('2026-12-17T20:00:00Z');
  assert.equal((await handle(post(good), two, { store: m2.store, uuid, now, fetch: siteverify({ blog: ['timeout-or-duplicate'], inclusive: [] }) })).status, 400);
  assert.deepEqual(seen, ['blog'], 'an expired token is not retried');
  const res = await handle(adminReq('/api/problems'), cfg, { store: m2.store, now });
  const { problems } = await res.json() as { problems: { action: string; detail: string }[] };
  assert.equal(problems[0].action, 'turnstile_failed');
  assert.match(problems[0].detail, /secret 1: timeout-or-duplicate/);
});

test('inbox protection: repeats, link-stuffed messages and leads past the daily cap are saved but not emailed', async () => {
  const sent: OutgoingEmail[] = [];
  const email = { async send(msg: OutgoingEmail) { sent.push(msg); return {}; } };
  const mailCfg = { ...cfg, RATE_LIMIT_PER_HOUR: '100', NOTIFY_EMAIL_TO: 'owner@example.com', NOTIFY_EMAIL_FROM: 'enquiries@example.org', NOTIFY_EMAIL_DAILY_MAX: '2' };
  const m = memStore();
  const send = (body: Record<string, string>) => handle(post(body), mailCfg, { store: m.store, uuid, fetch: okTurnstile, email });
  await send(good);
  await send(good); // same email again: repeat
  await send({ ...good, email: 'spam@example.com', description: 'Cheap SEO http://a.example http://b.example www.c.example buy now' });
  await send({ ...good, email: 'b@example.com' });
  await send({ ...good, email: 'c@example.com' }); // third email today: over the cap of 2
  assert.equal(m.leads.size, 5);
  assert.deepEqual(sent.map((x) => x.replyTo.email), ['ada@example.co.uk', 'b@example.com']);
  const res = await handle(adminReq('/api/problems'), cfg, { store: m.store });
  const { problems } = await res.json() as { problems: { detail: string }[] };
  assert.deepEqual(problems.map((p) => p.detail), ['skipped daily cap']);
});

test('a Turnstile token solved on a hostname that is not allowed is refused', async () => {
  const m = memStore();
  const f = (async () => new Response(JSON.stringify({ success: true, hostname: 'evil.example' }))) as unknown as typeof fetch;
  assert.equal((await handle(post(good), cfg, { store: m.store, uuid, fetch: f })).status, 400);
  assert.equal(m.leads.size, 0);
  const ok = (async () => new Response(JSON.stringify({ success: true, hostname: 'www.suggestionsblog.co.uk' }))) as unknown as typeof fetch;
  assert.equal((await handle(post(good), cfg, { store: m.store, uuid, fetch: ok })).status, 200);
});
