// Request handling for the leads worker. Storage and network calls are injected so the whole flow
// is tested in tests/leads-worker.test.ts without Cloudflare.
//
//   POST /leads                    public: validate, rate-limit, verify Turnstile, store, notify
//   GET  /api/leads?status=new     admin (Bearer ADMIN_TOKEN): list leads, newest first
//   POST /api/leads/:id/status     admin: { "status": "contacted" } moves a lead along the pipeline
//   GET  /api/leads.csv            admin: export (recorded in the audit log)
//   DELETE /api/leads/:id          admin: erase a lead (data subject request)
import { STATUSES, bearer, checkLead, corsFor, csvCell, dayOf, hourOf, isStatus, MAX_BODY_BYTES, parseList, pickFields, safeEqual, sha256, type Fields, type Lead, type Status } from './lib.ts';

export interface Config {
  ALLOWED_ORIGINS: string;
  SERVICES?: string;
  LEAD_RETENTION_DAYS?: string;
  RATE_LIMIT_PER_HOUR?: string;
  ADMIN_TOKEN?: string;
  TURNSTILE_SECRET?: string;
  /** "true" only in local development. */
  ALLOW_NO_TURNSTILE?: string;
  NOTIFY_WEBHOOK?: string;
}

export interface Store {
  salt(day: string): Promise<string>;
  hit(hour: string, key: string): Promise<number>;
  insert(lead: Lead): Promise<void>;
  list(status: Status | null, limit: number): Promise<Lead[]>;
  setStatus(id: string, status: Status, now: string): Promise<boolean>;
  remove(id: string): Promise<boolean>;
  audit(action: string, leadId: string | null, detail: string | null, now: string): Promise<void>;
  purge(cutoffIso: string, hourCutoff: string, dayCutoff: string): Promise<void>;
}

export interface Deps {
  store: Store;
  now?: () => Date;
  uuid?: () => string;
  fetch?: typeof fetch;
  /** Background work (notifications); in the Worker this is ctx.waitUntil. */
  defer?: (p: Promise<unknown>) => void;
}

const BASE_HEADERS: Record<string, string> = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...BASE_HEADERS, ...extra } });

export async function handle(req: Request, cfg: Config, deps: Deps): Promise<Response> {
  const url = new URL(req.url);
  const p = url.pathname;
  if (p === '/leads') return submit(req, cfg, deps);
  if (p.startsWith('/api/')) return admin(req, cfg, deps, url);
  return json({ error: 'Not found' }, 404);
}

// ------------------------------------------------------------------ public submission

async function submit(req: Request, cfg: Config, deps: Deps): Promise<Response> {
  const origin = req.headers.get('Origin');
  const cors = corsFor(origin, parseList(cfg.ALLOWED_ORIGINS));
  if (req.method === 'OPTIONS') return cors ? new Response(null, { status: 204, headers: { ...BASE_HEADERS, ...cors } }) : json({ error: 'Origin not allowed' }, 403);
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405, { Allow: 'POST, OPTIONS' });
  // Browsers always send Origin on cross-site and same-site POSTs; a missing or unknown one is refused.
  if (!cors) return json({ error: 'Origin not allowed' }, 403);

  const len = Number(req.headers.get('Content-Length') ?? '0');
  if (len > MAX_BODY_BYTES) return json({ error: 'Too large' }, 413, cors);
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json({ error: 'Too large' }, 413, cors);

  let fields: Fields;
  try {
    fields = await readFields(raw, req.headers.get('Content-Type') ?? '');
  } catch {
    return json({ error: 'Unreadable form' }, 400, cors);
  }

  const now = (deps.now ?? (() => new Date()))();
  const ip = req.headers.get('CF-Connecting-IP') ?? '';
  const key = await sha256(`${await deps.store.salt(dayOf(now))}|${ip}`);
  const n = await deps.store.hit(hourOf(now), key);
  const limit = Number(cfg.RATE_LIMIT_PER_HOUR ?? '5') || 5;
  if (n > limit) return json({ error: 'Too many submissions. Please try again later or email us.' }, 429, { ...cors, 'Retry-After': '3600' });

  const check = checkLead(fields, parseList(cfg.SERVICES));
  // Bots get the same success response so they learn nothing; nothing is stored.
  if (!check.ok && check.spam) return json({ ok: true }, 200, cors);
  if (!check.ok) return json({ ok: false, errors: check.errors }, 422, cors);

  if (!(await turnstileOk(fields['cf-turnstile-response'], ip, cfg, deps))) return json({ ok: false, errors: { form: 'Please complete the spam check and try again.' } }, 400, cors);

  const iso = now.toISOString();
  const lead: Lead = { ...check.lead, id: (deps.uuid ?? (() => crypto.randomUUID()))(), created: iso, updated: iso, status: 'new', last_contact: null, site: new URL(origin!).host };
  await deps.store.insert(lead);
  if (cfg.NOTIFY_WEBHOOK && /^https:\/\//.test(cfg.NOTIFY_WEBHOOK)) {
    // The notification carries no personal data: only that a lead arrived, its service and site.
    const ping = (deps.fetch ?? fetch)(cfg.NOTIFY_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: `New ${lead.service} enquiry on ${lead.site}` }) }).catch(() => undefined);
    deps.defer ? deps.defer(ping) : await ping;
  }
  return json({ ok: true }, 200, cors);
}

async function readFields(raw: string, type: string): Promise<Fields> {
  if (type.startsWith('application/json')) {
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('bad json');
    return pickFields(Object.entries(obj));
  }
  if (type.startsWith('application/x-www-form-urlencoded')) return pickFields(new URLSearchParams(raw).entries());
  if (type.startsWith('multipart/form-data')) {
    const fd = await new Response(raw, { headers: { 'Content-Type': type } }).formData();
    return pickFields([...fd.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : '']));
  }
  throw new Error('unsupported type');
}

async function turnstileOk(token: string | undefined, ip: string, cfg: Config, deps: Deps): Promise<boolean> {
  if (!cfg.TURNSTILE_SECRET) return cfg.ALLOW_NO_TURNSTILE === 'true';
  if (!token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret: cfg.TURNSTILE_SECRET, response: token, ...(ip ? { remoteip: ip } : {}) });
  try {
    const r = await (deps.fetch ?? fetch)('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const data = (await r.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------ admin API

async function admin(req: Request, cfg: Config, deps: Deps, url: URL): Promise<Response> {
  const token = bearer(req.headers.get('Authorization'));
  // No token configured = the admin API is off.
  if (!cfg.ADMIN_TOKEN || cfg.ADMIN_TOKEN.length < 32 || !token || !safeEqual(token, cfg.ADMIN_TOKEN)) return json({ error: 'Unauthorised' }, 401, { 'WWW-Authenticate': 'Bearer' });
  const now = (deps.now ?? (() => new Date()))().toISOString();
  const s = deps.store;
  const p = url.pathname;

  if (p === '/api/leads' && req.method === 'GET') {
    const st = url.searchParams.get('status');
    if (st !== null && !isStatus(st)) return json({ error: 'Unknown status', statuses: STATUSES }, 400);
    const leads = await s.list(st as Status | null, 500);
    await s.audit('list', null, st, now);
    return json({ leads, statuses: STATUSES });
  }
  if (p === '/api/leads.csv' && req.method === 'GET') {
    const leads = await s.list(null, 5000);
    await s.audit('export', null, `${leads.length} rows`, now);
    const cols = ['id', 'created', 'site', 'page', 'name', 'email', 'company', 'service', 'budget', 'timeline', 'contact_method', 'description', 'marketing_consent', 'status', 'updated', 'last_contact'] as const;
    const csv = [cols.join(','), ...leads.map((l) => cols.map((c) => csvCell(l[c])).join(','))].join('\r\n');
    return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="leads.csv"', ...BASE_HEADERS } });
  }
  const m = p.match(/^\/api\/leads\/([0-9a-f-]{36})(\/status)?$/);
  if (m && m[2] && req.method === 'POST') {
    let body: unknown;
    try { body = await req.json(); } catch { return json({ error: 'Send JSON: {"status": "..."}' }, 400); }
    const status = (body as { status?: unknown })?.status;
    if (!isStatus(status)) return json({ error: 'Unknown status', statuses: STATUSES }, 400);
    if (!(await s.setStatus(m[1], status, now))) return json({ error: 'Not found' }, 404);
    await s.audit('status', m[1], status, now);
    return json({ ok: true });
  }
  if (m && !m[2] && req.method === 'DELETE') {
    if (!(await s.remove(m[1]))) return json({ error: 'Not found' }, 404);
    await s.audit('delete', m[1], null, now);
    return json({ ok: true });
  }
  return json({ error: 'Not found' }, 404);
}

// ------------------------------------------------------------------ retention

export async function purge(cfg: Config, store: Store, now: Date = new Date()): Promise<void> {
  const days = Math.max(30, Number(cfg.LEAD_RETENTION_DAYS ?? '730') || 730);
  const cutoff = new Date(now.getTime() - days * 86_400_000).toISOString();
  const hourCutoff = hourOf(new Date(now.getTime() - 2 * 3_600_000));
  await store.purge(cutoff, hourCutoff, dayOf(now));
}
