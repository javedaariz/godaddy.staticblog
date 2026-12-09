// Matching rules for the software flow of the Software Finder. Pure functions, tested in tests/.
import { calculate, toBasis, type CostResult, type PlanPrice, type VatBasis } from './pricing.ts';

export interface FinderPlan {
  id: string;
  product: string;
  plan: string;
  jobs: string[];
  pricing: PlanPrice;
  features: Record<string, boolean | null | undefined>;
  limits: string[];
  conditions?: string;
  sources: { title: string; url: string; checked: string }[];
  guide?: string;
  reviewNote?: string;
}

export interface Query { job: string; budget: number; seats: number; vat: VatBasis; required: string[] }
export interface Scored { plan: FinderPlan; result: CostResult }
export interface Unmet { label: string; count: number; kind: 'feature' | 'seats'; feature?: string }

export interface Match {
  total: number;
  /** Fully priced, meets every requirement, regular monthly cost within budget. Cheapest first. */
  fits: Scored[];
  /** Fully priced and meets every requirement, but over budget. Cheapest first. */
  overBudget: Scored[];
  /** The cheapest plan in overBudget, offered when nothing fits. */
  closest: Scored | null;
  /** Could meet the requirements, but a price, VAT basis, seat count or feature is not confirmed. */
  unknown: Scored[];
  /** Plans ruled out: a requirement is confirmed missing, or the team is too big. */
  fails: Scored[];
  /** When nothing fits or is close: which requirements no plan confirms. */
  unmet: Unmet[];
}

export function matchPlans(plans: FinderPlan[], q: Query, featureLabels: Record<string, string> = {}): Match {
  const candidates = plans.filter((p) => p.jobs.includes(q.job));
  const fits: Scored[] = [], overBudget: Scored[] = [], unknown: Scored[] = [], fails: Scored[] = [];
  for (const plan of candidates) {
    const result = calculate(plan.pricing, q.seats, q.vat);
    const vals = q.required.map((f) => plan.features[f]);
    const s = { plan, result };
    if (result.seatProblem || vals.some((v) => v === false)) fails.push(s);
    else if (!result.complete || vals.some((v) => v !== true)) unknown.push(s);
    else if (result.regularMonthly! <= q.budget) fits.push(s);
    else overBudget.push(s);
  }
  const byCost = (a: Scored, b: Scored) => a.result.regularMonthly! - b.result.regularMonthly! || a.result.firstYear! - b.result.firstYear!;
  fits.sort(byCost);
  overBudget.sort(byCost);
  const closest = fits.length === 0 && overBudget.length ? overBudget[0] : null;

  const unmet: Unmet[] = [];
  if (!fits.length && !closest && candidates.length) {
    for (const f of q.required) {
      const count = candidates.filter((p) => p.features[f] !== true).length;
      if (count) unmet.push({ label: featureLabels[f] ?? f, count, kind: 'feature', feature: f });
    }
    if (q.seats > 1) {
      const count = candidates.filter((p) => {
        const r = calculate(p.pricing, q.seats, q.vat);
        return !!r.seatProblem || r.missing.some((m) => /users/.test(m));
      }).length;
      if (count) unmet.push({ label: `${q.seats} users`, count, kind: 'seats' });
    }
    unmet.sort((a, b) => b.count - a.count);
  }
  return { total: candidates.length, fits, overBudget, closest, unknown, fails, unmet };
}

/** Old software links used ?p=mtd,vat,free... Map them to the new filters. */
export function legacySoftwarePriorities(p: string[]): { features: string[]; freeOnly: boolean } {
  const map: Record<string, string> = { mtd: 'mtdIt', vat: 'vatReturns' };
  const known = ['invoices', 'receipts', 'mtdIt', 'vatReturns', 'onlineBooking', 'cardPayments'];
  const features = [...new Set(p.map((x) => map[x] ?? x).filter((x) => known.includes(x)))];
  return { features, freeOnly: p.includes('free') };
}

// ======================================================================================
// Intelligent Software Finder (Phase 2)
//
// 1. Eligibility. Every mandatory requirement is a hard rule:
//    - confirmed `false`, too many users, wrong business type or wrong price type -> not eligible
//    - any mandatory detail not confirmed, or the price is incomplete             -> "needs checking"
//    - everything confirmed                                                       -> eligible
// 2. Eligible plans within budget are ranked by configurable weights (see src/data/scoring.ts).
//    Ties go to the cheaper plan. Nothing commercial is an input.
// 3. If nothing is eligible within budget, the closest alternatives are returned with the
//    unmet requirements and the budget gap spelt out.
// ======================================================================================

export type FactValue = boolean | null | undefined;
export type Group = 'feature' | 'integration' | 'security' | 'hosting';
export type PricePref = 'any' | 'free' | 'paid';

export interface FinderPlanV2 extends FinderPlan {
  /** Catalogue product id (src/data/products.ts). */
  productId?: string;
  /** Business types the provider says the plan is for. Undefined = no restriction published. */
  suitableFor?: string[];
}

export interface FinderQuery {
  job: string;
  /** Regular monthly budget in pence, in the chosen VAT basis. */
  budget: number;
  seats: number;
  vat: VatBasis;
  must: string[];
  nice: string[];
  businessType?: string;
  pricePref?: PricePref;
}

export interface Weight { key: string; weight: number }

export interface Explanation {
  /** Mandatory requirements the plan confirms. */
  satisfied: string[];
  /** Optional requirements the plan confirms. */
  niceMet: string[];
  /** Optional requirements the plan does not have (confirmed no). */
  niceMissing: string[];
  /** Requirements or facts we could not confirm. */
  unknown: string[];
  /** Mandatory requirements the plan confirms it does not meet (alternatives only). */
  unmet: string[];
}

export interface Costs {
  /** Regular monthly cost after any introductory offer (annual plans divided by 12). */
  monthly: number | null;
  firstYear: number | null;
  /** Monthly cost during the introductory offer, if there is one. */
  promoMonthly: number | null;
  promoMonths: number;
  perUserMonthly: number | null;
  /** Due on day one (annual plans are billed upfront). */
  initialDue: number | null;
  /** Known extra charges: add-ons and per-user charges that apply to this team. */
  extras: string[];
}

export interface Ranked {
  plan: FinderPlanV2;
  result: CostResult;
  costs: Costs;
  /** 0-100 weighted suitability, only for eligible plans. */
  score: number | null;
  parts: Record<string, number>;
  why: Explanation;
  /** Positive = pence per month over budget. */
  overBy: number;
}

export interface FinderResult {
  total: number;
  eligible: Ranked[];
  overBudget: Ranked[];
  needsChecking: Ranked[];
  notEligible: Ranked[];
  /** Filled only when nothing is eligible within budget. Up to 3, closest first. */
  alternatives: Ranked[];
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function costsFor(plan: FinderPlan, r: CostResult, seats: number, vat: VatBasis): Costs {
  const promo = plan.pricing.promo && !plan.pricing.free ? plan.pricing.promo : null;
  let promoMonthly: number | null = null;
  let promoMonths = 0;
  if (promo && r.complete) {
    const scratch: string[] = [];
    const per = toBasis(promo.price, plan.pricing.pricesIncludeVat, vat, scratch);
    promoMonths = plan.pricing.billing === 'annual' ? promo.periods * 12 : promo.periods;
    promoMonthly = plan.pricing.billing === 'annual' ? Math.round(per / 12) : per;
    // Extra users and monthly add-ons are still charged during the offer.
    promoMonthly += r.regularMonthly! - Math.round(toBasis(plan.pricing.price ?? 0, plan.pricing.pricesIncludeVat, vat, scratch) / (plan.pricing.billing === 'annual' ? 12 : 1));
  }
  const extras: string[] = [];
  if (r.extraSeats > 0) extras.push(`${r.extraSeats} extra ${r.extraSeats === 1 ? 'user' : 'users'}`);
  for (const a of plan.pricing.addOns ?? []) extras.push(a.amount === null ? `${a.name} (price not confirmed)` : `${a.name} (${a.per === 'one-off' ? 'one-off' : 'per ' + a.per}${a.perUser ? ', per user' : ''})`);
  return {
    monthly: r.regularMonthly,
    firstYear: r.firstYear,
    promoMonthly,
    promoMonths,
    perUserMonthly: r.regularMonthly === null ? null : Math.round(r.regularMonthly / Math.max(1, seats)),
    initialDue: r.initialDue,
    extras,
  };
}

const share = (keys: string[], f: Record<string, FactValue>) => (keys.length ? keys.filter((k) => f[k] === true).length / keys.length : 1);

/** Weighted suitability for an eligible plan, 0-100, with the part scores (0-1) that make it up. */
export function suitability(
  plan: FinderPlan,
  r: CostResult,
  q: FinderQuery,
  groups: Record<string, Group>,
  weights: Weight[],
): { score: number; parts: Record<string, number> } {
  const nice = (g: Group) => q.nice.filter((k) => groups[k] === g);
  const cost = r.regularMonthly ?? 0;
  const budgetPart = q.budget > 0 ? clamp01((q.budget - cost) / q.budget) * 0.5 + 0.5 : cost === 0 ? 1 : 0;
  const seatCost = r.breakdown.filter((l) => /^Extra users/.test(l.label)).reduce((s, l) => s + l.amount, 0);
  const teamPart = r.firstYear ? clamp01(1 - seatCost / r.firstYear) : 1;
  const parts: Record<string, number> = {
    features: share(nice('feature'), plan.features),
    budget: budgetPart,
    team: teamPart,
    security: share([...nice('security'), ...nice('hosting')], plan.features),
    integrations: share(nice('integration'), plan.features),
  };
  const totalW = weights.reduce((s, w) => s + w.weight, 0) || 1;
  const score = weights.reduce((s, w) => s + (parts[w.key] ?? 0) * w.weight, 0) / totalW;
  return { score: Math.round(score * 1000) / 10, parts };
}

export function findSoftware(
  plans: FinderPlanV2[],
  q: FinderQuery,
  groups: Record<string, Group>,
  weights: Weight[],
  labels: Record<string, string> = {},
): FinderResult {
  const L = (k: string) => labels[k] ?? k;
  const candidates = plans.filter((p) => p.jobs.includes(q.job));
  const eligible: Ranked[] = [], overBudget: Ranked[] = [], needsChecking: Ranked[] = [], notEligible: Ranked[] = [];

  for (const plan of candidates) {
    const result = calculate(plan.pricing, q.seats, q.vat);
    const costs = costsFor(plan, result, q.seats, q.vat);
    const f = plan.features;
    const why: Explanation = { satisfied: [], niceMet: [], niceMissing: [], unknown: [], unmet: [] };
    let hardFail = false;
    let unsure = false;

    for (const k of q.must) {
      if (f[k] === true) why.satisfied.push(L(k));
      else if (f[k] === false) { why.unmet.push(L(k)); hardFail = true; }
      else { why.unknown.push(`${L(k)} (required)`); unsure = true; }
    }
    for (const k of q.nice) {
      if (f[k] === true) why.niceMet.push(L(k));
      else if (f[k] === false) why.niceMissing.push(L(k));
      else why.unknown.push(L(k));
    }
    if (q.businessType && plan.suitableFor && !plan.suitableFor.includes(q.businessType)) {
      why.unmet.push(`Suitable for your business type (${plan.suitableFor.map((x) => x.replace('-', ' ')).join(', ')} only)`);
      hardFail = true;
    } else if (q.businessType && plan.suitableFor) why.satisfied.push('Suitable for your business type');
    if (q.pricePref === 'free' && !plan.pricing.free) { why.unmet.push('Free plan'); hardFail = true; }
    if (q.pricePref === 'paid' && plan.pricing.free) { why.unmet.push('Paid plan (you chose paid only)'); hardFail = true; }
    if (result.seatProblem) { why.unmet.push(`${q.seats} users: plan ${result.seatProblem}`); hardFail = true; }
    for (const m of result.missing) why.unknown.push(`Price detail: ${m}`);
    if (!result.complete && !result.seatProblem) unsure = true;

    const overBy = result.regularMonthly !== null ? Math.max(0, result.regularMonthly - q.budget) : 0;
    const r: Ranked = { plan, result, costs, score: null, parts: {}, why, overBy };
    if (hardFail) notEligible.push(r);
    else if (unsure) needsChecking.push(r);
    else if (overBy > 0) overBudget.push(r);
    else {
      const s = suitability(plan, result, q, groups, weights);
      r.score = s.score; r.parts = s.parts;
      eligible.push(r);
    }
  }

  const byCost = (a: Ranked, b: Ranked) => (a.costs.monthly ?? Infinity) - (b.costs.monthly ?? Infinity) || (a.costs.firstYear ?? Infinity) - (b.costs.firstYear ?? Infinity);
  eligible.sort((a, b) => b.score! - a.score! || byCost(a, b));
  overBudget.sort((a, b) => a.overBy - b.overBy || byCost(a, b));
  needsChecking.sort(byCost);
  notEligible.sort((a, b) => a.why.unmet.length - b.why.unmet.length || byCost(a, b));

  let alternatives: Ranked[] = [];
  if (!eligible.length) {
    // Closest first: fewest unmet requirements, then smallest budget gap. Only priced plans.
    alternatives = [...overBudget, ...notEligible.filter((x) => x.result.complete)]
      .sort((a, b) => a.why.unmet.length - b.why.unmet.length || a.overBy - b.overBy || byCost(a, b))
      .slice(0, 3);
  }
  return { total: candidates.length, eligible, overBudget, needsChecking, notEligible, alternatives };
}

/** Product-level facts apply to every plan unless the plan sets its own value. */
export function mergeFacts(productFacts: Record<string, FactValue>, planFacts: Record<string, FactValue>): Record<string, FactValue> {
  const out: Record<string, FactValue> = { ...productFacts };
  for (const [k, v] of Object.entries(planFacts)) if (v !== undefined) out[k] = v;
  return out;
}
