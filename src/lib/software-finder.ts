// Matching rules for the software flow of the Budget Finder. Pure functions, tested in tests/.
import { calculate, type CostResult, type PlanPrice, type VatBasis } from './pricing.ts';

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
