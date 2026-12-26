// Introductory offers for /deals/. Pure, tested in tests/deals.test.ts.
// The price facts come from the plan records (src/data/software-plans.ts); src/data/deals.ts only
// says which offers were seen on the provider's page and when. An offer drops off the page when
// it ends, or DEAL_MAX_AGE_DAYS after it was last confirmed, whichever comes first.
import type { SoftwarePlan } from '../data/software-plans.ts';

export interface DealEntry {
  /** Plan id in src/data/software-plans.ts. The plan must have a `promo`. */
  planId: string;
  /** ISO date the offer was last seen on the provider's own page. */
  confirmed: string;
  /** Last day of the offer, if the provider publishes one. */
  ends: string | null;
}

export interface Deal {
  plan: SoftwarePlan;
  /** Whole-number percentage off the regular price. */
  percentOff: number;
  /** "for 6 months", "for the first year". */
  duration: string;
  offerPrice: number;
  regularPrice: number;
  unit: 'month' | 'year';
  confirmed: Date;
  ends: Date | null;
  /** The offer is hidden from this moment. */
  expires: Date;
}

export const DEAL_MAX_AGE_DAYS = 30;
const DAY = 86_400_000;

export function liveDeals(entries: DealEntry[], plans: SoftwarePlan[], now: Date = new Date()): Deal[] {
  const out: Deal[] = [];
  for (const e of entries) {
    const plan = plans.find((p) => p.id === e.planId);
    const promo = plan?.pricing.promo;
    if (!plan || !promo || plan.pricing.price === null || promo.price >= plan.pricing.price) throw new Error(`Deal "${e.planId}": no plan with an introductory price`);
    const confirmed = new Date(e.confirmed);
    const ends = e.ends ? new Date(e.ends) : null;
    if (Number.isNaN(+confirmed) || (ends && Number.isNaN(+ends))) throw new Error(`Deal "${e.planId}": bad date`);
    const expires = new Date(Math.min(+confirmed + DEAL_MAX_AGE_DAYS * DAY, ends ? +ends + DAY : Infinity));
    if (now >= expires) continue;
    const unit = plan.pricing.billing === 'annual' ? 'year' : 'month';
    out.push({
      plan, unit, confirmed, ends, expires,
      percentOff: Math.round((1 - promo.price / plan.pricing.price) * 100),
      duration: promo.periods === 1 ? `for the first ${unit}` : `for ${promo.periods} ${unit}s`,
      offerPrice: promo.price,
      regularPrice: plan.pricing.price,
    });
  }
  return out.sort((a, b) => a.plan.pricing.name.localeCompare(b.plan.pricing.name));
}
