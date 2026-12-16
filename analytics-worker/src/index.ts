// Suggestions Blog visitor analytics: a Cloudflare Worker with a D1 database.
//
//   POST /collect        beacon from the website (page views and allow-listed events)
//   GET  /admin/         the admin panel (sign in with ADMIN_TOKEN)
//   POST /api/login      checks the token, records the sign-in in the audit log
//   GET  /api/summary    dashboard numbers for a date range and filters
//   GET  /api/events     raw event log, newest first (for audit and validation)
//   GET  /api/export.csv raw events as CSV (recorded in the audit log)
//   GET  /api/audit      admin audit log, ingest validation counts and retention status
//   cron (daily)         deletes old salts and data older than RETENTION_DAYS
import {
  csvCell, dayOf, daysBetween, isBot, parseFilters, parseList, parsePayload, parseRange, parseUA,
  randomSalt, safeEqual, visitorHash, whereClause,
} from './lib.ts';
import panelHtml from './panel/index.html';
import panelJs from './panel/app.js.txt';
import panelCss from './panel/app.css.txt';

const escHtml = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** The panel page with this deployment's site name and main host filled in. */
function panelFor(env: Env): string {
  const name = escHtml((env.SITE_NAME ?? '').trim() || 'Suggestions Blog');
  const host = escHtml(parseList(env.SITE_HOSTS)[0] ?? '');
  return panelHtml.replaceAll('{{SITE_NAME}}', name).replaceAll('{{SITE_HOST}}', host);
}

export interface Env {
  DB: D1Database;
  /** Secret: set with `wrangler secret put ADMIN_TOKEN`. Long and random (32+ characters). */
  ADMIN_TOKEN?: string;
  /** Hosts the site is served from, comma separated. */
  SITE_HOSTS: string;
  /** Shown in the admin panel. Optional; defaults to "Suggestions Blog". */
  SITE_NAME?: string;
  /** Origins allowed to send beacons, comma separated. */
  ALLOWED_ORIGINS: string;
  /** Days to keep raw events (default 395, about 13 months). */
  RETENTION_DAYS?: string;
  /** "true" drops beacons from browsers that send Global Privacy Control. */
  RESPECT_GPC?: string;
}

type Outcome = 'accepted' | 'bot' | 'invalid' | 'origin' | 'opted_out' | 'too_large';

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'no-store',
};
const PANEL_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SECURITY_HEADERS } });

const nowIso = () => new Date().toISOString().slice(0, 19) + 'Z';

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      if (p === '/collect') return await collect(req, env, ctx);
      if (p === '/' || p === '/admin') return Response.redirect(new URL('/admin/', url).href, 302);
      if (p === '/admin/') return asset(panelFor(env), 'text/html; charset=utf-8', { 'Content-Security-Policy': PANEL_CSP, 'X-Frame-Options': 'DENY' });
      if (p === '/admin/app.js') return asset(panelJs, 'text/javascript; charset=utf-8');
      if (p === '/admin/app.css') return asset(panelCss, 'text/css; charset=utf-8');
      if (p.startsWith('/api/')) return await api(req, env, url);
      return new Response('Not found', { status: 404, headers: SECURITY_HEADERS });
    } catch (err) {
      console.error(err);
      return json({ error: 'Server error' }, 500);
    }
  },

  async scheduled(_c: ScheduledController, env: Env): Promise<void> {
    await purge(env);
  },
};

function asset(body: string, type: string, extra: Record<string, string> = {}) {
  return new Response(body, { headers: { 'Content-Type': type, ...SECURITY_HEADERS, ...extra } });
}

// ---------------------------------------------------------------- collection

async function collect(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const origin = req.headers.get('Origin') ?? '';
  const allowed = parseList(env.ALLOWED_ORIGINS).includes(origin.toLowerCase());
  const cors: Record<string, string> = allowed ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : {};
  if (req.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers: cors });
  if (req.method !== 'POST') return new Response(null, { status: 405, headers: cors });

  const day = dayOf(new Date());
  const done = (outcome: Outcome) => {
    ctx.waitUntil(count(env, day, outcome));
    // Always 202: a beacon never learns why it was dropped.
    return new Response(null, { status: 202, headers: cors });
  };
  if (!allowed) return done('origin');
  if (Number(req.headers.get('Content-Length') ?? 0) > 2048) return done('too_large');
  const ua = req.headers.get('User-Agent') ?? '';
  if (isBot(ua)) return done('bot');
  if (env.RESPECT_GPC !== 'false' && (req.headers.get('Sec-GPC') === '1')) return done('opted_out');

  const hosts = parseList(env.SITE_HOSTS);
  const body = await req.text();
  if (body.length > 2048) return done('too_large');
  const data = parsePayload(body, hosts);
  if (!data) return done('invalid');

  const cf = (req as Request & { cf?: IncomingRequestCfProperties }).cf;
  const ip = req.headers.get('CF-Connecting-IP') ?? '';
  const salt = await todaysSalt(env, day);
  const visitor = await visitorHash(salt, ip, ua, hosts[0] ?? '');
  const { browser, os, device } = parseUA(ua, data.width);
  const str = (v: unknown, n = 80) => (typeof v === 'string' && v ? v.slice(0, n) : null);

  ctx.waitUntil(
    env.DB.batch([
      env.DB.prepare(
        `INSERT INTO events (ts, day, name, path, props, visitor, referrer, utm_source, utm_medium, utm_campaign, country, region, city, device, browser, os)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        nowIso(), day, data.name, data.path, Object.keys(data.props).length ? JSON.stringify(data.props) : null, visitor,
        data.referrer, data.utm.source, data.utm.medium, data.utm.campaign,
        str(cf?.country, 2), str(cf?.region), str(cf?.city), device, browser, os,
      ),
      countStmt(env, day, 'accepted'),
    ]),
  );
  return new Response(null, { status: 202, headers: cors });
}

function countStmt(env: Env, day: string, outcome: Outcome) {
  return env.DB.prepare('INSERT INTO ingest_log (day, outcome, n) VALUES (?, ?, 1) ON CONFLICT (day, outcome) DO UPDATE SET n = n + 1').bind(day, outcome);
}
async function count(env: Env, day: string, outcome: Outcome) {
  await countStmt(env, day, outcome).run();
}

async function todaysSalt(env: Env, day: string): Promise<string> {
  const row = await env.DB.prepare('SELECT salt FROM salts WHERE day = ?').bind(day).first<{ salt: string }>();
  if (row) return row.salt;
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)').bind(day, randomSalt()),
    env.DB.prepare('DELETE FROM salts WHERE day < ?').bind(day),
  ]);
  const again = await env.DB.prepare('SELECT salt FROM salts WHERE day = ?').bind(day).first<{ salt: string }>();
  return again!.salt;
}

// ---------------------------------------------------------------- retention

async function purge(env: Env) {
  const keep = Math.max(30, Number(env.RETENTION_DAYS ?? 395) || 395);
  const today = dayOf(new Date());
  const cutoff = dayOf(new Date(Date.now() - keep * 86400000));
  const auditCutoff = new Date(Date.now() - 730 * 86400000).toISOString();
  const r = await env.DB.batch([
    env.DB.prepare('DELETE FROM salts WHERE day < ?').bind(today),
    env.DB.prepare('DELETE FROM events WHERE day < ?').bind(cutoff),
    env.DB.prepare('DELETE FROM ingest_log WHERE day < ?').bind(cutoff),
    env.DB.prepare('DELETE FROM audit_log WHERE ts < ?').bind(auditCutoff),
  ]);
  const removed = r[1].meta.changes ?? 0;
  await audit(env, 'retention_purge', `kept ${keep} days; removed ${removed} events before ${cutoff}`, null, null);
}

// ---------------------------------------------------------------- admin API

async function audit(env: Env, action: string, detail: string | null, req: Request | null, browser: string | null) {
  const cf = (req as (Request & { cf?: IncomingRequestCfProperties }) | null)?.cf;
  await env.DB.prepare('INSERT INTO audit_log (ts, action, detail, country, browser) VALUES (?, ?, ?, ?, ?)')
    .bind(nowIso(), action, detail?.slice(0, 300) ?? null, typeof cf?.country === 'string' ? cf.country : null, browser)
    .run();
}

async function authorised(req: Request, env: Env): Promise<Response | null> {
  const token = env.ADMIN_TOKEN ?? '';
  if (token.length < 24) return json({ error: 'The admin panel is locked: set an ADMIN_TOKEN secret of at least 24 characters.' }, 503);
  const since = new Date(Date.now() - 15 * 60000).toISOString();
  const fails = await env.DB.prepare("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'login_failed' AND ts >= ?").bind(since).first<{ n: number }>();
  if ((fails?.n ?? 0) >= 20) return json({ error: 'Too many failed sign-ins. Try again in 15 minutes.' }, 429);
  const given = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!given || !safeEqual(given, token)) {
    await audit(env, 'login_failed', new URL(req.url).pathname, req, parseUA(req.headers.get('User-Agent') ?? '', null).browser);
    return json({ error: 'Wrong admin token.' }, 401);
  }
  return null;
}

async function api(req: Request, env: Env, url: URL): Promise<Response> {
  const denied = await authorised(req, env);
  if (denied) return denied;
  const browser = parseUA(req.headers.get('User-Agent') ?? '', null).browser;
  const route = url.pathname;

  if (route === '/api/login' && req.method === 'POST') {
    await audit(env, 'login', null, req, browser);
    return json({ ok: true });
  }
  if (req.method !== 'GET') return json({ error: 'Method not allowed' }, 405);

  const range = parseRange(url.searchParams.get('from'), url.searchParams.get('to'));
  if (!range) return json({ error: 'Invalid date range (YYYY-MM-DD, up to 400 days).' }, 400);
  const filters = parseFilters(url.searchParams);
  const describe = `${range.from}..${range.to}${Object.keys(filters).length ? ' ' + JSON.stringify(filters) : ''}`;

  if (route === '/api/summary') {
    if (url.searchParams.get('log') !== '0') await audit(env, 'view_dashboard', describe, req, browser);
    return json(await summary(env, range, filters));
  }
  if (route === '/api/events') {
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 50));
    const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
    if (offset === 0) await audit(env, 'view_events', describe, req, browser);
    const w = whereClause(range, filters);
    const [rows, total] = await env.DB.batch([
      env.DB.prepare(`SELECT id, ts, name, path, props, substr(visitor, 1, 8) AS visitor, referrer, utm_source, utm_medium, utm_campaign, country, region, city, device, browser, os FROM events WHERE ${w.sql} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...w.args, limit, offset),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM events WHERE ${w.sql}`).bind(...w.args),
    ]);
    return json({ range, rows: rows.results, total: (total.results[0] as { n: number }).n, limit, offset });
  }
  if (route === '/api/export.csv') {
    const w = whereClause(range, filters);
    const rows = await env.DB.prepare(`SELECT id, ts, day, name, path, props, substr(visitor, 1, 8) AS visitor, referrer, utm_source, utm_medium, utm_campaign, country, region, city, device, browser, os FROM events WHERE ${w.sql} ORDER BY id LIMIT 100000`).bind(...w.args).all();
    await audit(env, 'export_csv', `${describe}; ${rows.results.length} rows`, req, browser);
    const cols = ['id', 'ts', 'day', 'name', 'path', 'props', 'visitor', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'country', 'region', 'city', 'device', 'browser', 'os'];
    const lines = [cols.join(','), ...rows.results.map((r) => cols.map((c) => csvCell((r as Record<string, unknown>)[c])).join(','))];
    return new Response(lines.join('\r\n') + '\r\n', {
      headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="visitors-${range.from}-to-${range.to}.csv"`, ...SECURITY_HEADERS },
    });
  }
  if (route === '/api/audit') {
    const [log, ingest, stats] = await env.DB.batch([
      env.DB.prepare('SELECT ts, action, detail, country, browser FROM audit_log ORDER BY id DESC LIMIT 300'),
      env.DB.prepare('SELECT day, outcome, n FROM ingest_log WHERE day BETWEEN ? AND ? ORDER BY day DESC').bind(range.from, range.to),
      env.DB.prepare('SELECT COUNT(*) AS events, MIN(day) AS oldest, MAX(ts) AS newest FROM events'),
    ]);
    return json({
      range,
      log: log.results,
      ingest: ingest.results,
      store: stats.results[0],
      retentionDays: Math.max(30, Number(env.RETENTION_DAYS ?? 395) || 395),
      respectGpc: env.RESPECT_GPC !== 'false',
    });
  }
  return json({ error: 'Not found' }, 404);
}

type Range = { from: string; to: string };

async function summary(env: Env, range: Range, filters: ReturnType<typeof parseFilters>) {
  const span = daysBetween(range.from, range.to).length;
  const prevTo = dayOf(new Date(Date.parse(range.from) - 86400000));
  const prev = { from: dayOf(new Date(Date.parse(prevTo) - (span - 1) * 86400000)), to: prevTo };
  const w = whereClause(range, filters);
  const wp = whereClause(prev, filters);
  const pv = `${w.sql} AND name = 'pageview'`;
  const q = (sql: string, args: unknown[] = w.args) => env.DB.prepare(sql).bind(...args);
  const uv = "COUNT(DISTINCT day || ':' || visitor)";
  const top = (col: string, extra = '') => q(`SELECT ${col} AS k${extra}, ${uv} AS visitors, COUNT(*) AS views FROM events WHERE ${pv} GROUP BY ${col} ORDER BY visitors DESC, views DESC LIMIT 50`);
  const totals = (where: string) => `SELECT COUNT(*) AS views, ${uv} AS visitors,
      (SELECT COUNT(*) FROM (SELECT 1 FROM events WHERE ${where} AND name = 'pageview' AND visitor IS NOT NULL GROUP BY day, visitor HAVING COUNT(*) = 1)) AS bounces
    FROM events WHERE ${where} AND name = 'pageview'`;
  const live = new Date(Date.now() - 30 * 60000).toISOString().slice(0, 19) + 'Z';

  const r = await env.DB.batch([
    q(totals(w.sql), [...w.args, ...w.args]),
    q(totals(wp.sql), [...wp.args, ...wp.args]),
    q(`SELECT day, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors FROM events WHERE ${pv} GROUP BY day`),
    top('path'),
    top('referrer'),
    top('country'),
    top('city', ', country, region'),
    top('device'),
    top('browser'),
    top('os'),
    top('utm_source'),
    top('utm_campaign'),
    q(`SELECT name AS k, COUNT(*) AS views, ${uv} AS visitors FROM events WHERE ${w.sql} AND name != 'pageview' GROUP BY name ORDER BY views DESC`),
    env.DB.prepare("SELECT COUNT(DISTINCT visitor) AS n FROM events WHERE ts >= ? AND name = 'pageview'").bind(live),
  ]);
  const rows = (i: number) => r[i].results as Record<string, unknown>[];
  const byDay = new Map(rows(2).map((x) => [x.day as string, x]));
  return {
    range,
    previous: prev,
    filters,
    totals: rows(0)[0],
    previousTotals: rows(1)[0],
    series: daysBetween(range.from, range.to).map((d) => ({ day: d, views: Number(byDay.get(d)?.views ?? 0), visitors: Number(byDay.get(d)?.visitors ?? 0) })),
    pages: rows(3),
    referrers: rows(4),
    countries: rows(5),
    cities: rows(6),
    devices: rows(7),
    browsers: rows(8),
    os: rows(9),
    sources: rows(10),
    campaigns: rows(11),
    events: rows(12),
    liveVisitors: Number((rows(13)[0] as { n: number }).n ?? 0),
  };
}
