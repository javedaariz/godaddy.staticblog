// Saved results: pure helpers for shareable links and emailed summaries. Tested in
// tests/share.test.ts. Nothing here sends data anywhere: links are built in the browser and
// only leave it when the reader copies them or chooses to email a result.
import type { AddOn, PlanPrice } from './pricing.ts';

export const MAX_SUMMARY = 1500;
export const MAX_CALC_PLANS = 4;

/** Only links back to this site's own pages are ever offered or emailed. */
export function sameSiteUrl(raw: string, origin: string): string {
  try {
    const u = new URL(raw, origin);
    const o = new URL(origin);
    if (u.origin !== o.origin) return '';
    u.hash = '';
    return u.href;
  } catch {
    return '';
  }
}

/** Plain-text summary for email: no markup, collapsed whitespace, capped length. */
export function plainSummary(lines: string[], max = MAX_SUMMARY): string {
  const text = lines
    .map((l) => l.replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text;
}

// ---------- Cost calculator state ----------
// Unchanged checked plans travel as ids (?plans=a,b&seats=3&vat=inc). Anything edited travels
// as one versioned, base64url JSON value (?calc=...), validated field by field on the way back in.

export type CalcCard = { preset: string | null; plan: PlanPrice | null };
export type CalcState = { seats: number; vat: 'ex' | 'inc'; cards: CalcCard[] };

const toB64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

const pence = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 100_000_000 ? v : null);
const str = (v: unknown, max = 80): string => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, max) : '');
const id = (v: unknown): string | null => (typeof v === 'string' && /^[a-z0-9-]{1,80}$/.test(v) ? v : null);

function cleanPlan(v: unknown): PlanPrice | null {
  if (!v || typeof v !== 'object') return null;
  const p = v as Record<string, unknown>;
  const seats = p.includedSeats === 'unlimited' ? 'unlimited' : typeof p.includedSeats === 'number' && Number.isInteger(p.includedSeats) && p.includedSeats >= 0 && p.includedSeats <= 10_000 ? p.includedSeats : null;
  const promo = p.promo && typeof p.promo === 'object' ? (p.promo as Record<string, unknown>) : null;
  const promoPrice = promo ? pence(promo.price) : null;
  const periods = promo && typeof promo.periods === 'number' && Number.isInteger(promo.periods) && promo.periods >= 1 && promo.periods <= 36 ? promo.periods : null;
  const addOns: AddOn[] = (Array.isArray(p.addOns) ? p.addOns : []).slice(0, 10).flatMap((a): AddOn[] => {
    if (!a || typeof a !== 'object') return [];
    const x = a as Record<string, unknown>;
    const per = x.per === 'month' || x.per === 'year' || x.per === 'one-off' ? x.per : null;
    if (!per) return [];
    return [{ name: str(x.name) || 'Extra charge', amount: pence(x.amount), per, perUser: x.perUser === true }];
  });
  return {
    name: str(p.name),
    free: p.free === true,
    billing: p.billing === 'annual' ? 'annual' : 'monthly',
    price: p.free === true ? 0 : pence(p.price),
    pricesIncludeVat: p.pricesIncludeVat === true ? true : p.pricesIncludeVat === false ? false : null,
    includedSeats: seats,
    extraSeat: pence(p.extraSeat),
    promo: promoPrice !== null && periods ? { price: promoPrice, periods } : null,
    addOns,
  };
}

const cleanSeats = (v: unknown) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 500 ? n : 1;
};

/** Builds the query string for a calculator result. */
export function encodeCalc(state: CalcState): string {
  const q = new URLSearchParams();
  const cards = state.cards.slice(0, MAX_CALC_PLANS);
  if (cards.every((c) => c.preset && !c.plan)) {
    q.set('plans', cards.map((c) => c.preset).join(','));
  } else {
    q.set('calc', toB64Url(JSON.stringify({ v: 1, c: cards.map((c) => (c.plan ? { s: c.preset, p: c.plan } : { s: c.preset })) })));
  }
  if (state.seats !== 1) q.set('seats', String(state.seats));
  if (state.vat === 'inc') q.set('vat', 'inc');
  return q.toString();
}

/** Reads a calculator result from a query string. Bad or tampered values are dropped, never trusted. */
export function decodeCalc(search: string): CalcState {
  const q = new URLSearchParams(search);
  const seats = cleanSeats(q.get('seats'));
  const vat = q.get('vat') === 'inc' ? 'inc' : 'ex';
  let cards: CalcCard[] = [];
  const raw = q.get('calc');
  if (raw && raw.length <= 8000) {
    try {
      const data = JSON.parse(fromB64Url(raw));
      if (data && data.v === 1 && Array.isArray(data.c)) {
        cards = data.c.slice(0, MAX_CALC_PLANS).map((c: Record<string, unknown>) => ({ preset: id(c?.s), plan: cleanPlan(c?.p) }));
      }
    } catch {
      cards = [];
    }
  }
  if (!cards.length) {
    cards = (q.get('plans') || '').split(',').map(id).filter((x): x is string => !!x).slice(0, MAX_CALC_PLANS).map((preset) => ({ preset, plan: null }));
  }
  return { seats, vat, cards };
}

/** True when two plans would cost the same: used to keep links short for unedited checked plans. */
export function samePlan(a: PlanPrice | null, b: PlanPrice | null): boolean {
  const norm = (p: PlanPrice | null) => (p ? JSON.stringify(cleanPlan(p)) : 'null');
  return norm(a) === norm(b);
}
