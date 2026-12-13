// Pure helpers for the visitor analytics worker. No Cloudflare APIs here, so the root test
// suite (tests/analytics-worker.test.ts) runs them in plain Node.
//
// Privacy rules this file enforces (see docs/visitor-analytics.md):
// - The IP address is never stored. It is only mixed into a one-way hash with a salt that is
//   replaced every day and then deleted, so a visitor can't be followed from one day to the next.
// - The full user agent is never stored, only browser family, OS family and device type.
// - Only the path of a page is kept. Query strings are dropped, except UTM campaign tags.
// - Referrers are reduced to the host name (e.g. "google.com").
import { sanitiseEvent } from '../../src/lib/analytics.ts';

export interface Payload {
  name: string;
  path: string;
  referrer: string | null;
  utm: { source: string | null; medium: string | null; campaign: string | null };
  width: number | null;
  props: Record<string, string>;
}

const MAX_BODY = 2048;
const SAFE = /^[a-z0-9][a-z0-9 _.+/-]{0,59}$/i;

/** Lower-cases and trims a UTM value. Anything that isn't short and plain (an email, free text) is dropped. */
export function cleanTag(v: string | null | undefined): string | null {
  const s = (v ?? '').trim().toLowerCase();
  return SAFE.test(s) && !s.includes('@') ? s : null;
}

/** Path only, max 200 chars, no query or hash. Returns null for a URL that isn't on one of our hosts. */
export function cleanPage(href: unknown, hosts: readonly string[]): { path: string; utm: Payload['utm'] } | null {
  if (typeof href !== 'string' || href.length > 1000) return null;
  let u: URL;
  try { u = new URL(href); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || !hosts.includes(u.hostname.toLowerCase())) return null;
  let path = u.pathname.replace(/\/{2,}/g, '/');
  try { path = decodeURI(path); } catch { /* keep encoded */ }
  // Something that looks like an email address or a long number in a path is never kept.
  if (/@|\d{6,}/.test(path)) path = '/(redacted)';
  if (path.length > 200) path = path.slice(0, 200);
  return {
    path,
    utm: { source: cleanTag(u.searchParams.get('utm_source')), medium: cleanTag(u.searchParams.get('utm_medium')), campaign: cleanTag(u.searchParams.get('utm_campaign')) },
  };
}

/** Host name of the referring site, without "www.". null for direct visits and our own pages. */
export function referrerHost(ref: unknown, hosts: readonly string[]): string | null {
  if (typeof ref !== 'string' || !ref) return null;
  try {
    const u = new URL(ref);
    if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.toLowerCase();
    if (hosts.includes(h)) return null;
    return h.replace(/^www\./, '').slice(0, 100);
  } catch {
    return null;
  }
}

/** Parses and validates a beacon body. Returns null if anything required is missing or unsafe. */
export function parsePayload(body: string, hosts: readonly string[]): Payload | null {
  if (!body || body.length > MAX_BODY) return null;
  let raw: Record<string, unknown>;
  try { raw = JSON.parse(body); } catch { return null; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const page = cleanPage(raw.u, hosts);
  if (!page) return null;
  let name = 'pageview';
  let props: Record<string, string> = {};
  if (raw.n !== undefined && raw.n !== 'pageview') {
    const e = sanitiseEvent(String(raw.n), (raw.p && typeof raw.p === 'object' ? raw.p : {}) as Record<string, unknown>);
    if (!e) return null;
    name = e.name;
    props = e.props;
  }
  const w = Number(raw.w);
  return { name, path: page.path, referrer: referrerHost(raw.r, hosts), utm: page.utm, width: Number.isFinite(w) && w > 0 && w < 10000 ? Math.round(w) : null, props };
}

const BOT = /bot|crawl|spider|slurp|preview|fetch|monitor|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|curl|wget|python|java\/|go-http|axios|node-fetch|okhttp|phantom|selenium|playwright|puppeteer|facebookexternalhit|embedly|whatsapp|telegram|discord|semrush|ahrefs|mj12|dotbot|petal|bytespider|gptbot|claudebot|ccbot|perplexity/i;

export function isBot(ua: string | null | undefined): boolean {
  return !ua || ua.length < 20 || BOT.test(ua);
}

/** Browser family, OS family and device type. Version numbers are deliberately not kept. */
export function parseUA(ua: string, width: number | null): { browser: string; os: string; device: string } {
  const browser =
    /Edg\//.test(ua) ? 'Edge'
    : /OPR\/|Opera/.test(ua) ? 'Opera'
    : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox\/|FxiOS/.test(ua) ? 'Firefox'
    : /Chrome\/|CriOS/.test(ua) ? 'Chrome'
    : /Safari\//.test(ua) ? 'Safari'
    : 'Other';
  const os =
    /iPhone|iPad|iPod/.test(ua) ? 'iOS'
    : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows'
    : /Mac OS X|Macintosh/.test(ua) ? 'macOS'
    : /CrOS/.test(ua) ? 'ChromeOS'
    : /Linux/.test(ua) ? 'Linux'
    : 'Other';
  let device: string;
  if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) device = 'Tablet';
  else if (/Mobi|iPhone|iPod/.test(ua)) device = 'Mobile';
  else if (width !== null && width < 768) device = 'Mobile';
  else if (width !== null && width < 1024 && os !== 'Windows' && os !== 'macOS') device = 'Tablet';
  else device = 'Desktop';
  return { browser, os, device };
}

/** UTC calendar day, YYYY-MM-DD. */
export const dayOf = (d: Date) => d.toISOString().slice(0, 10);

/** One-way daily visitor hash: SHA-256(salt | ip | ua | host), first 16 bytes as hex. */
export async function visitorHash(salt: string, ip: string, ua: string, host: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}|${ip}|${ua}|${host}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf).slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomSalt(): string {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Compares two strings in time that doesn't depend on where they differ. */
export function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_RANGE_DAYS = 400;

/** Validates a from/to date range (inclusive, UTC days). Defaults to the last 30 days. */
export function parseRange(from: string | null, to: string | null, now = new Date()): { from: string; to: string } | null {
  const today = dayOf(now);
  const t = to ?? today;
  const f = from ?? dayOf(new Date(Date.parse(t) - 29 * 86400000));
  if (!DATE.test(f) || !DATE.test(t) || Number.isNaN(Date.parse(f)) || Number.isNaN(Date.parse(t))) return null;
  const span = (Date.parse(t) - Date.parse(f)) / 86400000;
  if (span < 0 || span > MAX_RANGE_DAYS) return null;
  return { from: f, to: t };
}

/** Every day from..to inclusive, so the chart shows zero days instead of skipping them. */
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += 86400000) out.push(dayOf(new Date(t)));
  return out;
}

/** Dashboard filters: only these columns, only short plain values. */
export const FILTERS = ['country', 'city', 'path', 'referrer', 'device', 'browser', 'os', 'name'] as const;
export type Filter = (typeof FILTERS)[number];

export function parseFilters(q: URLSearchParams): Partial<Record<Filter, string>> {
  const out: Partial<Record<Filter, string>> = {};
  for (const f of FILTERS) {
    const v = q.get(f);
    if (v !== null && v.length > 0 && v.length <= 200 && !/[\u0000-\u001f]/.test(v)) out[f] = v;
  }
  return out;
}

/** WHERE clause for a range plus filters, with bound parameters only (no values in the SQL). */
export function whereClause(range: { from: string; to: string }, filters: Partial<Record<Filter, string>>): { sql: string; args: string[] } {
  const parts = ['day BETWEEN ? AND ?'];
  const args = [range.from, range.to];
  for (const f of FILTERS) {
    const v = filters[f];
    if (v === undefined) continue;
    if (v === '(none)') parts.push(`${f} IS NULL`);
    else { parts.push(`${f} = ?`); args.push(v); }
  }
  return { sql: parts.join(' AND '), args };
}

/** CSV cell: quoted, and a leading = + - @ is neutralised so a spreadsheet can't run it as a formula. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function parseList(v: string | undefined): string[] {
  return (v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}
