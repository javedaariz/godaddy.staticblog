// Plans as the Software Finder sees them: each plan's own facts layered over its product's facts.
// Deliberately imports nothing commercial (no affiliate data).
import { softwarePlans, features } from './software-plans.ts';
import { productById } from './products.ts';
import { mergeFacts, type FinderPlanV2, type Group } from '../lib/software-finder.ts';

export const finderPlans: FinderPlanV2[] = softwarePlans.map((p) => ({
  ...p,
  features: mergeFacts(productById[p.productId]?.facts ?? {}, p.features),
}));

export const featureGroupOf = Object.fromEntries(Object.entries(features).map(([k, f]) => [k, f.group])) as Record<string, Group>;
export const featureLabels = Object.fromEntries(Object.entries(features).map(([k, f]) => [k, f.label])) as Record<string, string>;
