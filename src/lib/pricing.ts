// Shared software pricing engine, used by the Software Finder, the 12-month
// Software Cost Calculator and the regression tests in tests/pricing.test.ts.
//
// Rules
// - All money is integer pence. Never floats of pounds.
// - `null` means "unknown". It is never treated as zero or unlimited.
//   A genuinely free plan sets `free: true`.
// - Prices are entered as published: per billing period (a month or a year),
//   either including or excluding VAT. Results are converted to the VAT basis
//   the reader picks, line by line, so VAT is never added twice.
// - Plain TypeScript only (no enums), so Node can run the tests directly.

export type Billing = 'monthly' | 'annual';
export type VatBasis = 'ex' | 'inc';
/** 'unlimited' is only used when the provider says so explicitly. */
export type Seats = number | 'unlimited' | null;

export interface AddOn {
  name: string;
  /** Pence, in the same VAT basis as the plan's prices. null = unknown. */
  amount: number | null;
  per: 'month' | 'year' | 'one-off';
  /** Charged for every user (seat) rather than once. */
  perUser?: boolean;
}

export interface Promo {
  /** Price per billing period during the offer, pence. */
  price: number;
  /** How many billing periods the offer lasts (months for monthly, years for annual). */
  periods: number;
}

export interface PlanPrice {
  name: string;
  /** A genuinely free plan. Different from a plan whose price is unknown. */
  free?: boolean;
  billing: Billing;
  /** Regular base price per billing period, pence. null = unknown. */
  price: number | null;
  /** true = entered prices include VAT, false = exclude VAT, null = unknown. */
  pricesIncludeVat: boolean | null;
  /** Users included in the base price. */
  includedSeats: Seats;
  /** Cost of each extra user per billing period, pence. null = unknown. */
  extraSeat?: number | null;
  /** Most users the plan allows. undefined/null = not stated (unknown). */
  maxSeats?: Seats;
  promo?: Promo | null;
  addOns?: AddOn[];
}

export interface Line { label: string; amount: number }

export interface CostResult {
  /** false when something needed for this calculation is unknown. */
  complete: boolean;
  /** Plain-English list of the missing details. */
  missing: string[];
  /** The plan cannot serve this many users. */
  seatProblem: string | null;
  billing: Billing;
  vat: VatBasis;
  /** Paid on day one: first period's base price, extra seats, add-ons due up front and one-off charges. */
  initialDue: number | null;
  firstYear: number | null;
  breakdown: Line[];
  /** Regular cost after any promotion, per year, excluding one-off charges. For annual billing this is the actual annual charge. */
  regularAnnual: number | null;
  /** regularAnnual / 12, rounded to the nearest penny. */
  regularMonthly: number | null;
  extraSeats: number;
}

export const VAT_RATE_PERCENT = 20;

/** Convert pence from the plan's VAT basis to the requested basis. */
export function toBasis(pence: number, includesVat: boolean | null, basis: VatBasis, missing: string[]): number {
  if (pence === 0) return 0;
  if (includesVat === null) {
    if (!missing.includes('whether prices include VAT')) missing.push('whether prices include VAT');
    return pence;
  }
  if (includesVat && basis === 'ex') return Math.round((pence * 100) / (100 + VAT_RATE_PERCENT));
  if (!includesVat && basis === 'inc') return Math.round((pence * (100 + VAT_RATE_PERCENT)) / 100);
  return pence;
}

export function seatsNeeded(plan: Pick<PlanPrice, 'includedSeats' | 'maxSeats'>, seats: number): { extra: number; problem: string | null; unknown: string | null } {
  const max = plan.maxSeats;
  if (typeof max === 'number' && seats > max) return { extra: 0, problem: `allows up to ${max} ${max === 1 ? 'user' : 'users'}`, unknown: null };
  const inc = plan.includedSeats;
  if (inc === 'unlimited') return { extra: 0, problem: null, unknown: null };
  if (inc === null) return seats <= 1 ? { extra: 0, problem: null, unknown: null } : { extra: 0, problem: null, unknown: 'how many users are included' };
  return { extra: Math.max(0, seats - inc), problem: null, unknown: null };
}

export function calculate(plan: PlanPrice, seats = 1, vat: VatBasis = 'ex'): CostResult {
  const missing: string[] = [];
  const periods = plan.billing === 'monthly' ? 12 : 1;
  const unit = plan.billing === 'monthly' ? 'month' : 'year';
  const s = seatsNeeded(plan, seats);
  if (s.unknown) missing.push(s.unknown);
  const v = (p: number) => toBasis(p, plan.free && plan.price === 0 ? false : plan.pricesIncludeVat, vat, missing);

  const base = plan.free ? 0 : plan.price;
  if (base === null) missing.push('the regular price');
  const extraUnit = s.extra > 0 ? plan.extraSeat ?? null : 0;
  if (extraUnit === null) missing.push('the price of each extra user');

  const breakdown: Line[] = [];
  let firstYear = 0;
  let initial = 0;
  let regularAnnual = 0;

  if (base !== null) {
    const promo = !plan.free && plan.promo && plan.promo.periods > 0 ? plan.promo : null;
    const promoPeriods = promo ? Math.min(promo.periods, periods) : 0;
    if (promo && promoPeriods > 0) {
      const amt = v(promo.price) * promoPeriods;
      breakdown.push({ label: `Introductory price: ${promoPeriods} × ${fmt(v(promo.price))} per ${unit}`, amount: amt });
      firstYear += amt;
    }
    if (periods - promoPeriods > 0) {
      const amt = v(base) * (periods - promoPeriods);
      breakdown.push({ label: `${plan.free ? 'Free plan' : 'Regular price'}: ${periods - promoPeriods} × ${fmt(v(base))} per ${unit}`, amount: amt });
      firstYear += amt;
    }
    initial += promo && promoPeriods > 0 ? v(promo.price) : v(base);
    regularAnnual += v(base) * periods;
  }

  if (s.extra > 0 && extraUnit !== null) {
    const per = v(extraUnit) * s.extra;
    breakdown.push({ label: `Extra users: ${s.extra} × ${fmt(v(extraUnit))} per ${unit}, ${periods} ${periods === 1 ? unit : unit + 's'}`, amount: per * periods });
    firstYear += per * periods;
    initial += per;
    regularAnnual += per * periods;
  }

  for (const a of plan.addOns ?? []) {
    if (a.amount === null) { missing.push(`the price of ${a.name}`); continue; }
    const qty = a.perUser ? seats : 1;
    const each = v(a.amount) * qty;
    const who = a.perUser ? ` × ${seats} ${seats === 1 ? 'user' : 'users'}` : '';
    if (a.per === 'month') {
      breakdown.push({ label: `${a.name}: ${fmt(v(a.amount))}${who} per month, 12 months`, amount: each * 12 });
      firstYear += each * 12; regularAnnual += each * 12;
      initial += plan.billing === 'monthly' ? each : each * 12;
    } else if (a.per === 'year') {
      breakdown.push({ label: `${a.name}: ${fmt(v(a.amount))}${who} per year`, amount: each });
      firstYear += each; regularAnnual += each; initial += each;
    } else {
      breakdown.push({ label: `${a.name}: one-off ${fmt(v(a.amount))}${who}`, amount: each });
      firstYear += each; initial += each;
    }
  }

  const complete = missing.length === 0 && !s.problem;
  return {
    complete,
    missing,
    seatProblem: s.problem,
    billing: plan.billing,
    vat,
    initialDue: complete ? initial : null,
    firstYear: complete ? firstYear : null,
    breakdown,
    regularAnnual: complete ? regularAnnual : null,
    regularMonthly: complete ? Math.round(regularAnnual / 12) : null,
    extraSeats: s.extra,
  };
}

/** Format pence as £1,234.56 (or £0.00). */
export function fmt(pence: number): string {
  const neg = pence < 0;
  const p = Math.abs(Math.round(pence));
  const pounds = Math.floor(p / 100).toLocaleString('en-GB');
  return `${neg ? '−' : ''}£${pounds}.${String(p % 100).padStart(2, '0')}`;
}

/** Parse "12.50", "£1,200" or "12" into pence. Returns null for blank or invalid input. */
export function parsePounds(input: string): number | null {
  const t = input.replace(/[£,\s]/g, '');
  if (t === '') return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const [w, f = ''] = t.split('.');
  return Number(w) * 100 + Number((f + '00').slice(0, 2));
}

/** Regular monthly and first-year cost per user, rounded to the penny. null when the total is unknown. */
export function perUser(r: Pick<CostResult, 'regularMonthly' | 'firstYear'>, seats: number): { monthly: number | null; firstYear: number | null } {
  const n = Math.max(1, Math.floor(seats));
  return {
    monthly: r.regularMonthly === null ? null : Math.round(r.regularMonthly / n),
    firstYear: r.firstYear === null ? null : Math.round(r.firstYear / n),
  };
}
