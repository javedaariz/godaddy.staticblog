// Helpers for the AI tools directory. Pure functions, tested in tests/ai-tools.test.ts.
import { aiTools, aiCategories, aiCategoryKeys, audiences, type AiTool, type AiCategory, type Audience, type AiPlan } from '../data/ai-tools.ts';

/** URL segments under /ai-tools/ that are pages, so no tool may use them as a slug. */
export const reservedSlugs = ['categories', 'free', 'for-business', 'for-developers', 'for-content-creators', 'for-students'];

export const audienceRoutes: { slug: string; audience: Audience; title: string; heading: string; lead: string }[] = [
  { slug: 'for-business', audience: 'business', title: 'AI tools for business', heading: 'AI tools for businesses and teams', lead: 'Tools whose plans or features are aimed at businesses and teams. Check data handling and per-seat cost before you roll one out.' },
  { slug: 'for-developers', audience: 'developers', title: 'AI tools for developers', heading: 'AI tools for software developers', lead: 'Coding assistants, local model runners and automation platforms developers can build on.' },
  { slug: 'for-content-creators', audience: 'content-creators', title: 'AI tools for content creators', heading: 'AI tools for content creators', lead: 'Assistants and generators for writing, video, voice and images. Check each tool’s commercial use terms before publishing what it makes.' },
  { slug: 'for-students', audience: 'students', title: 'AI tools for students', heading: 'AI tools for students and learners', lead: 'Assistants and research tools suited to study. Check your course’s rules on AI use before relying on one.' },
];

export const isLive = (t: AiTool) => t.editorial === 'published' || t.editorial === 'needs-update';
export const liveTools = (all: AiTool[] = aiTools) => all.filter(isLive).sort((a, b) => a.name.localeCompare(b.name));

export const inCategory = (t: AiTool, c: AiCategory) => t.category === c || t.alsoIn.includes(c);
export const forAudience = (t: AiTool, a: Audience) => t.audiences.includes(a);

/** Categories with at least one live tool, in taxonomy order. */
export function populatedCategories(all: AiTool[] = aiTools): AiCategory[] {
  const live = liveTools(all);
  return aiCategoryKeys.filter((c) => live.some((t) => inCategory(t, c)));
}

const symbols = { GBP: '£', USD: '$', EUR: '€' } as const;
const per = { month: '/month', year: '/year', usage: ' usage-based', 'one-off': ' one-off' } as const;

export function formatPrice(p: Pick<AiPlan, 'price' | 'currency' | 'billing' | 'perUser'>): string {
  if (p.price === null) return 'Price not confirmed';
  if (p.price === 0) return 'Free';
  const amount = p.price / 100;
  const s = amount.toLocaleString('en-GB', { minimumFractionDigits: p.price % 100 ? 2 : 0, maximumFractionDigits: 2 });
  return `${symbols[p.currency]}${s}${p.perUser ? ' per user' : ''}${per[p.billing]}`;
}

/** Cheapest confirmed paid monthly-billed price, in its own currency (no conversion). */
export function lowestPaidMonthly(t: AiTool): AiPlan | null {
  const paid = t.plans.filter((p) => p.price !== null && p.price > 0 && p.billing === 'month');
  return paid.sort((a, b) => (a.price as number) - (b.price as number))[0] ?? null;
}

/** One-line price summary for cards. Never invents a figure. */
export function priceSummary(t: AiTool): string {
  const low = lowestPaidMonthly(t);
  const free = t.freePlan === true || t.plans.some((p) => p.price === 0);
  if (free && low) return `Free plan · paid from ${formatPrice({ ...low, perUser: low.perUser })}`;
  if (free) return 'Free plan available';
  if (low) return `From ${formatPrice(low)}`;
  if (t.plans.length === 0 && t.openSource) return 'Open-source software';
  return 'Price not confirmed';
}

/** Space-separated filter tokens used by the directory's client-side filters. */
export function filterTokens(t: AiTool): string {
  const out: string[] = [];
  if (t.freePlan === true || t.plans.some((p) => p.price === 0)) out.push('free');
  if (t.plans.some((p) => p.price !== null && p.price > 0)) out.push('paid');
  if (t.api === true) out.push('api');
  if (t.openSource === true) out.push('open-source');
  if (t.deployment.includes('local') || t.deployment.includes('self-hosted')) out.push('private');
  for (const d of t.deployment) out.push(`deploy-${d}`);
  for (const a of t.audiences) out.push(`aud-${a}`);
  out.push(`cat-${t.category}`, ...t.alsoIn.map((c) => `cat-${c}`));
  return [...new Set(out)].join(' ');
}

/** Parses ?tools=a,b,c from a share link: known live slugs only, no duplicates, at most 4. */
export function parseCompare(param: string | null, all: AiTool[] = aiTools): string[] {
  const live = new Set(liveTools(all).map((t) => t.slug));
  const out: string[] = [];
  for (const raw of (param ?? '').split(',')) {
    const s = raw.trim().toLowerCase();
    if (live.has(s) && !out.includes(s)) out.push(s);
    if (out.length === 4) break;
  }
  return out;
}

export { aiCategories, audiences };
