// Request handling for the leads worker. Storage and network calls are injected so the whole flow
// is tested in tests/leads-worker.test.ts without Cloudflare.
//
//   POST /leads                    public: validate, rate-limit, verify Turnstile, store, notify
//   GET  /admin/                   leads panel (sign in with ADMIN_TOKEN; static page, no data)
//   GET  /api/leads?status=new     admin (Bearer ADMIN_TOKEN): list leads with follow-up, newest first
//   GET  /api/leads/:id            admin: one lead with its notes and follow-up
//   POST /api/leads/:id/status     admin: { "status": "contacted" } moves a lead along the pipeline
//   POST /api/leads/:id/notes      admin: { "kind": "email", "text": "..." } logs communication
//   POST /api/leads/:id/followup   admin: { "owner", "next_action", "next_action_due" }
//   GET  /api/problems             admin: failed spam checks and notification emails, last 7 days
//   GET  /api/leads.csv            admin: export (recorded in the audit log)
//   DELETE /api/leads/:id          admin: erase a lead and its notes (data subject request)
import { NOTE_KINDS, STATUSES, bearer, buildNotification, checkLead, corsFor, csvCell, dayOf, headerSafe, hourOf, isStatus, MAX_BODY_BYTES, normaliseStatus, parseList, pickFields, safeEqual, sha256, type Fields, type FollowUp, type Lead, type Note, type NoteKind, type OutgoingEmail, type Status } from './lib.ts';

export interface Config {
  ALLOWED_ORIGINS: string;
  SERVICES?: string;
  LEAD_RETENTION_DAYS?: string;
  RATE_LIMIT_PER_HOUR?: string;
  ADMIN_TOKEN?: string;
  TURNSTILE_SECRET?: string;
  /** Secret of a second Turnstile widget (e.g. one per site); tried when the first secret doesn't match. */
  TURNSTILE_SECRET_2?: string;
  /** "true" only in local development. */
  ALLOW_NO_TURNSTILE?: string;
  NOTIFY_WEBHOOK?: string;
  /** Where "new enquiry" emails go: a verified destination address in Cloudflare Email Routing. */
  NOTIFY_EMAIL_TO?: string;
  /** Sender on a domain with Cloudflare Email Routing enabled, e.g. enquiries@inclusiveinventions.com. */
  NOTIFY_EMAIL_FROM?: string;
  /** Only send email for leads from these hosts (comma-separated). Empty = every site. */
  NOTIFY_EMAIL_SITES?: string;
  /** Most notification emails per day (UTC); later leads are still stored and shown in the panel. Default 20. */
  NOTIFY_EMAIL_DAILY_MAX?: string;
}

export interface LeadRow extends Lead, Partial<Omit<FollowUp, 'lead_id'>> {}

export interface Store {
  salt(day: string): Promise<string>;
  hit(hour: string, key: string): Promise<number>;
  insert(lead: Lead): Promise<void>;
  list(status: Status | null, limit: number): Promise<LeadRow[]>;
  get(id: string): Promise<LeadRow | null>;
  /** Most recent earlier lead with this email since the given time, for duplicate flags. */
  findRecent(email: string, sinceIso: string, excludeId: string): Promise<{ id: string; created: string } | null>;
  notes(id: string): Promise<Note[]>;
  addNote(id: string, kind: NoteKind, text: string, now: string): Promise<boolean>;
  setFollowUp(f: FollowUp): Promise<boolean>;
  setStatus(id: string, status: Status, now: string): Promise<boolean>;
  remove(id: string): Promise<boolean>;
  audit(action: string, leadId: string | null, detail: string | null, now: string): Promise<void>;
  /** Recent failed spam checks and failed notification emails, newest first (no personal data). */
  problems(sinceIso: string): Promise<{ ts: string; action: string; detail: string | null }[]>;
  purge(cutoffIso: string, hourCutoff: string, dayCutoff: string): Promise<void>;
}

export interface Deps {
  store: Store;
  now?: () => Date;
  uuid?: () => string;
  fetch?: typeof fetch;
  /** Background work (notifications); in the Worker this is ctx.waitUntil. */
  defer?: (p: Promise<unknown>) => void;
  /** Cloudflare send_email binding (Email Service). Absent = no email notifications. */
  email?: { send(message: OutgoingEmail): Promise<unknown> };
  /** Leads panel files (bundled as text by index.ts). Absent = no panel. */
  panel?: { html: string; js: string; css: string };
}

const PANEL_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const DUPLICATE_WINDOW_DAYS = 30;
const SPAM_LINKS = 3;
const linkCount = (t: string) => (t.match(/https?:\/\/|www\./gi) ?? []).length;

const BASE_HEADERS: Record<string, string> = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' };
const asset = (body: string, type: string, extra: Record<string, string> = {}) => new Response(body, { headers: { 'Content-Type': type, ...BASE_HEADERS, ...extra } });
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...BASE_HEADERS, ...extra } });

export async function handle(req: Request, cfg: Config, deps: Deps): Promise<Response> {
  const url = new URL(req.url);
  const p = url.pathname;
  if (p === '/leads') return submit(req, cfg, deps);
  if (deps.panel && req.method === 'GET') {
    if (p === '/' || p === '/admin') return Response.redirect(new URL('/admin/', url).href, 302);
    if (p === '/admin/') return asset(deps.panel.html, 'text/html; charset=utf-8', { 'Content-Security-Policy': PANEL_CSP, 'X-Frame-Options': 'DENY' });
    if (p === '/admin/app.js') return asset(deps.panel.js, 'text/javascript; charset=utf-8');
    if (p === '/admin/app.css') return asset(deps.panel.css, 'text/css; charset=utf-8');
  }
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

  const ts = await turnstileCheck(fields['cf-turnstile-response'], ip, cfg, deps);
  if (!ts.ok) await deps.store.audit('turnstile_failed', null, ts.detail, now.toISOString());
  if (!ts.ok) return json({ ok: false, errors: { form: 'Please complete the spam check and try again.' } }, 400, cors);

  const iso = now.toISOString();
  const lead: Lead = { ...check.lead, id: (deps.uuid ?? (() => crypto.randomUUID()))(), created: iso, updated: iso, status: 'new', last_contact: null, site: new URL(origin!).host };
  await deps.store.insert(lead);
  const since = new Date(now.getTime() - DUPLICATE_WINDOW_DAYS * 86_400_000).toISOString();
  const dup = await deps.store.findRecent(lead.email, since, lead.id);
  if (dup) await deps.store.setFollowUp({ lead_id: lead.id, owner: null, next_action: null, next_action_due: null, duplicate_of: dup.id });

  const work: Promise<unknown>[] = [];
  if (cfg.NOTIFY_WEBHOOK && /^https:\/\//.test(cfg.NOTIFY_WEBHOOK)) {
    // The webhook carries no personal data: only that a lead arrived, its service and site.
    work.push((deps.fetch ?? fetch)(cfg.NOTIFY_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: `New ${lead.service} enquiry on ${lead.site}` }) }).catch(() => undefined));
  }
  const sites = parseList(cfg.NOTIFY_EMAIL_SITES);
  const mail = deps.email && (!sites.length || sites.includes(lead.site)) ? buildNotification(lead, { to: cfg.NOTIFY_EMAIL_TO, from: cfg.NOTIFY_EMAIL_FROM, panelUrl: new URL('/admin/', req.url).href, duplicateOf: dup }) : null;
  // Keep the inbox clean: repeats, link-stuffed messages and anything past the daily cap are stored
  // and shown in the panel, but not emailed.
  let skip = '';
  if (mail) {
    if (dup) skip = 'repeat enquiry';
    else if (linkCount(lead.description) >= SPAM_LINKS) skip = 'many links';
    else if ((await deps.store.hit(`${dayOf(now)}T24`, 'notify-email')) > (Number(cfg.NOTIFY_EMAIL_DAILY_MAX ?? '20') || 20)) skip = 'daily cap';
    if (skip) await deps.store.audit('notify_email', lead.id, `skipped ${skip}`, iso);
  }
  if (mail && !skip) {
    // Failures are recorded (code only, no personal data) and never fail the visitor's submission:
    // the lead is already stored and visible in the panel.
    work.push(deps.email!.send(mail).then(
      () => deps.store.audit('notify_email', lead.id, 'sent', iso),
      (err: unknown) => deps.store.audit('notify_email', lead.id, `failed ${headerSafe(String((err as { code?: string })?.code ?? (err as Error)?.name ?? 'error'), 60)}`, iso),
    ).catch(() => undefined));
  }
  if (work.length) {
    const all = Promise.all(work);
    deps.defer ? deps.defer(all) : await all;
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

// Returns Cloudflare's error codes on failure (no personal data) so a misconfiguration shows in the audit log.
async function turnstileCheck(token: string | undefined, ip: string, cfg: Config, deps: Deps): Promise<{ ok: boolean; detail: string }> {
  const secrets = [cfg.TURNSTILE_SECRET, cfg.TURNSTILE_SECRET_2].map((x) => x?.trim()).filter((x): x is string => !!x);
  if (!secrets.length) return { ok: cfg.ALLOW_NO_TURNSTILE === 'true', detail: 'no secret configured' };
  if (!token || token.length > 2048) return { ok: false, detail: 'missing token' };
  const allowedHosts = parseList(cfg.ALLOWED_ORIGINS).map((o) => { try { return new URL(o).hostname; } catch { return ''; } }).filter(Boolean);
  const details: string[] = [];
  for (const [i, secret] of secrets.entries()) {
    const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) });
    try {
      const r = await (deps.fetch ?? fetch)('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
      const data = (await r.json()) as { success?: boolean; 'error-codes'?: unknown; hostname?: unknown };
      if (data.success === true) {
        // A token solved on another site that shares the widget must not be accepted here.
        const host = typeof data.hostname === 'string' ? data.hostname.toLowerCase() : '';
        if (host && allowedHosts.length && !allowedHosts.includes(host)) return { ok: false, detail: headerSafe(`hostname not allowed: ${host}`, 120) };
        return { ok: true, detail: '' };
      }
      const codes = Array.isArray(data['error-codes']) ? data['error-codes'].map(String).join(' ') : 'unknown';
      details.push(headerSafe(`secret ${i + 1}: ${codes}`, 120));
      // A wrong secret or a token for another widget may succeed with the next secret; anything else won't.
      if (!/invalid-input-secret|invalid-input-response/.test(codes)) break;
    } catch {
      details.push(`secret ${i + 1}: siteverify unreachable`);
      break;
    }
  }
  return { ok: false, detail: details.join('; ') };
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
    const leads = (await s.list(st as Status | null, 500)).map((l) => ({ ...l, status: normaliseStatus(l.status) }));
    await s.audit('list', null, st, now);
    return json({ leads, statuses: STATUSES, noteKinds: NOTE_KINDS });
  }
  if (p === '/api/problems' && req.method === 'GET') {
    const since = new Date(Date.parse(now) - 7 * 86_400_000).toISOString();
    return json({ problems: await s.problems(since) });
  }
  if (p === '/api/leads.csv' && req.method === 'GET') {
    const leads = await s.list(null, 5000);
    await s.audit('export', null, `${leads.length} rows`, now);
    const cols = ['id', 'created', 'site', 'page', 'name', 'email', 'company', 'service', 'budget', 'timeline', 'contact_method', 'description', 'marketing_consent', 'status', 'updated', 'last_contact', 'owner', 'next_action', 'next_action_due', 'duplicate_of'] as const;
    const csv = [cols.join(','), ...leads.map((l) => cols.map((c) => csvCell(l[c])).join(','))].join('\r\n');
    return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="leads.csv"', ...BASE_HEADERS } });
  }
  const m = p.match(/^\/api\/leads\/([0-9a-f-]{36})(\/status|\/notes|\/followup)?$/);
  if (m && !m[2] && req.method === 'GET') {
    const lead = await s.get(m[1]);
    if (!lead) return json({ error: 'Not found' }, 404);
    await s.audit('view', m[1], null, now);
    return json({ lead: { ...lead, status: normaliseStatus(lead.status) }, notes: await s.notes(m[1]) });
  }
  if (m && (m[2] === '/notes' || m[2] === '/followup') && req.method === 'POST') {
    let body: Record<string, unknown>;
    try { body = (await req.json()) as Record<string, unknown>; } catch { return json({ error: 'Send JSON' }, 400); }
    if (!body || typeof body !== 'object') return json({ error: 'Send JSON' }, 400);
    if (m[2] === '/notes') {
      const kind = body.kind ?? 'note';
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!(NOTE_KINDS as readonly unknown[]).includes(kind)) return json({ error: 'Unknown kind', kinds: NOTE_KINDS }, 400);
      if (text.length < 1 || text.length > 4000) return json({ error: 'Note must be 1 to 4,000 characters' }, 400);
      if (!(await s.addNote(m[1], kind as NoteKind, text, now))) return json({ error: 'Not found' }, 404);
      await s.audit('note', m[1], kind as string, now);
      return json({ ok: true });
    }
    const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
    const due = str(body.next_action_due, 10);
    if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) return json({ error: 'next_action_due must be YYYY-MM-DD' }, 400);
    const existing = await s.get(m[1]);
    if (!existing) return json({ error: 'Not found' }, 404);
    await s.setFollowUp({ lead_id: m[1], owner: str(body.owner, 80), next_action: str(body.next_action, 300), next_action_due: due, duplicate_of: existing.duplicate_of ?? null });
    await s.audit('followup', m[1], null, now);
    return json({ ok: true });
  }
  if (m && m[2] === '/status' && req.method === 'POST') {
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
