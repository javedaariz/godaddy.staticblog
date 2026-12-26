// Direct sponsor adverts: rules and selection. Pure, tested in tests/sponsors.test.ts.
// A sponsor buys a labelled advert for fixed dates. It never buys a ranking, a score or a place
// in a comparison, and its advert is not shown on a page that compares its own products.
import type { AdPlacement } from './ads.ts';
import { hostAllowed } from './outbound.ts';

export interface Sponsor {
  /** Lowercase letters, numbers and hyphens. Used in click counts. */
  id: string;
  name: string;
  /** Where the advert goes (https). */
  url: string;
  headline: string;
  text: string;
  /** Button text, e.g. "See plans". */
  cta: string;
  placements: AdPlacement[];
  /** First and last day, ISO dates, both included. */
  starts: string;
  ends: string;
}

export const SPONSOR_LIMITS = { headline: 70, text: 200, cta: 30, days: 366 } as const;
const DAY = 86_400_000;
const date = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(s) : NaN);

export function sponsorIssues(s: Sponsor): string[] {
  const out: string[] = [];
  if (!/^[a-z0-9-]{1,60}$/.test(s.id)) out.push('id must be lowercase letters, numbers and hyphens');
  if (!s.name.trim()) out.push('name missing');
  let u: URL | null = null;
  try { u = new URL(s.url); } catch { /* reported below */ }
  if (!u || u.protocol !== 'https:' || u.username || u.password) out.push('url must be a plain https link');
  for (const k of ['headline', 'text', 'cta'] as const) {
    if (!s[k].trim()) out.push(`${k} missing`);
    else if (s[k].length > SPONSOR_LIMITS[k]) out.push(`${k} is over ${SPONSOR_LIMITS[k]} characters`);
  }
  if (!s.placements.length) out.push('no placements');
  const a = date(s.starts), b = date(s.ends);
  if (Number.isNaN(a) || Number.isNaN(b)) out.push('starts and ends must be YYYY-MM-DD');
  else if (b < a) out.push('ends before it starts');
  else if ((b - a) / DAY > SPONSOR_LIMITS.days) out.push('runs for over a year');
  return out;
}

/** Midnight UTC after the last day: the advert is hidden from then on. */
export const sponsorExpiry = (s: Sponsor) => new Date(date(s.ends) + DAY);

/**
 * The sponsor to show in a placement, or null. `pageLinks` are the product links on the page: a
 * sponsor whose site is one of them is skipped. Throws (failing the build) on a malformed entry.
 */
export function activeSponsor(placement: AdPlacement, sponsors: Sponsor[], pageLinks: string[] = [], now: Date = new Date()): Sponsor | null {
  for (const s of sponsors) {
    const issues = sponsorIssues(s);
    if (issues.length) throw new Error(`Sponsor "${s.id}" in src/data/sponsors.ts: ${issues.join(', ')}`);
  }
  const base = (url: string) => new URL(url).hostname.replace(/^www\./, '');
  const clash = (s: Sponsor) => pageLinks.some((l) => hostAllowed(base(l), [base(s.url)]) || hostAllowed(base(s.url), [base(l)]));
  return sponsors.find((s) => s.placements.includes(placement) && +now >= date(s.starts) && now < sponsorExpiry(s) && !clash(s)) ?? null;
}
