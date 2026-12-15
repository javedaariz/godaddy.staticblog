// AI tools directory: data model, taxonomy and records.
//
// Rules (brief §7, editorial policy):
// - `null` means "not confirmed". Never replace an unknown with a guess, 0 or "unlimited".
// - Every price needs the official source URL and the date it was read. `validateAiTool` and the
//   tests refuse a priced plan without them.
// - `assessment: 'research'` means read from official documentation, not tested by us. Only set
//   'hands-on' with dated test notes (`handsOnNotes`), and never invent ratings: there is no score field.
// - Affiliate programmes live in affiliate.ts, linked by host. Nothing here is read for ranking by
//   commission, and there is no commission data in this public repository.
// - Only `editorial: 'published'` records are built into public pages.

export const aiCategories = {
  chatbots: { label: 'AI chatbots and assistants', blurb: 'General assistants for writing, analysis and questions.' },
  coding: { label: 'AI coding assistants', blurb: 'Code completion, chat and agents inside the editor or terminal.' },
  agents: { label: 'AI agents', blurb: 'Tools that plan and carry out multi-step tasks with some autonomy.' },
  video: { label: 'AI video generators', blurb: 'Text-to-video, avatar presenters and AI video editing.' },
  image: { label: 'AI image generators', blurb: 'Images, illustrations and design assets from prompts.' },
  voice: { label: 'AI voice generators', blurb: 'Text-to-speech, voice cloning and dubbing.' },
  'website-builders': { label: 'AI website builders', blurb: 'Build and host a website with AI-generated layouts and copy.' },
  marketing: { label: 'AI marketing tools', blurb: 'Copy, campaigns and social content.' },
  seo: { label: 'AI SEO tools', blurb: 'Keyword research, content optimisation and site audits.' },
  research: { label: 'AI research assistants', blurb: 'Search with sources, literature and document analysis.' },
  presentations: { label: 'AI presentation tools', blurb: 'Slides and decks from an outline or document.' },
  productivity: { label: 'AI productivity tools', blurb: 'Notes, documents, meetings and everyday work.' },
  automation: { label: 'AI automation platforms', blurb: 'Connect apps and run workflows, with AI steps.' },
  'customer-support': { label: 'AI customer support', blurb: 'Chatbots, help desks and support agents.' },
  'business-software': { label: 'AI business software', blurb: 'CRM, operations and back-office tools with built-in AI.' },
  accounting: { label: 'AI accounting tools', blurb: 'Bookkeeping, receipts and reconciliation with AI help.' },
  education: { label: 'AI education tools', blurb: 'Tutoring, study aids and course creation.' },
  analytics: { label: 'AI data analytics', blurb: 'Ask questions of data, dashboards and analysis.' },
  'local-open-source': { label: 'Local and open-source AI models', blurb: 'Run models on your own hardware or servers.' },
} as const;

export type AiCategory = keyof typeof aiCategories;
export const aiCategoryKeys = Object.keys(aiCategories) as AiCategory[];

export const audiences = {
  business: 'Businesses and teams',
  developers: 'Software developers',
  'content-creators': 'Content creators',
  students: 'Students and learners',
  individuals: 'Personal use',
} as const;
export type Audience = keyof typeof audiences;

export type Platform = 'web' | 'windows' | 'macos' | 'linux' | 'ios' | 'android' | 'vscode' | 'jetbrains' | 'cli' | 'api' | 'browser-extension';
export type Deployment = 'cloud' | 'local' | 'self-hosted' | 'hybrid';
export type Billing = 'month' | 'year' | 'usage' | 'one-off';
export type Assessment = 'research' | 'hands-on';
export type AiEditorial = 'draft' | 'research' | 'fact-check' | 'published' | 'needs-update' | 'archived';

export interface Source {
  title: string;
  url: string;
  /** ISO date the page was read. */
  checked: string;
}

export interface AiPlan {
  name: string;
  /** Price in the smallest unit of `currency` (pence, cents) per `billing` period. null = not confirmed. 0 = free plan. */
  price: number | null;
  currency: 'GBP' | 'USD' | 'EUR';
  billing: Billing;
  /** Price is per user/seat. null = not confirmed. */
  perUser: boolean | null;
  /** Includes VAT/sales tax as published. null = not stated. */
  includesTax: boolean | null;
  /** Short plain-language note: usage caps, annual-only, etc. */
  note?: string;
  source: Source;
}

export interface AiTool {
  slug: string;
  name: string;
  provider: string;
  website: string;
  category: AiCategory;
  /** Other categories it genuinely fits. */
  alsoIn: AiCategory[];
  description: string;
  features: string[];
  plans: AiPlan[];
  freePlan: boolean | null;
  freeTrial: boolean | null;
  platforms: Platform[];
  api: boolean | null;
  integrations: string[];
  audiences: Audience[];
  deployment: Deployment[];
  openSource: boolean | null;
  advantages: string[];
  limitations: string[];
  privacy: {
    /** Provider says consumer/free inputs may be used to train models by default. null = not confirmed. */
    trainsOnInputsByDefault: boolean | null;
    /** An opt-out or business plan that excludes training is documented. */
    trainingOptOut: boolean | null;
    /** A data processing agreement is offered. */
    dpa: boolean | null;
    notes: string | null;
    policyUrl: string | null;
  };
  /** Commercial use restrictions in plain language. null = not checked. */
  commercialUse: string | null;
  sources: Source[];
  /** ISO date of the last full check of this record. */
  lastVerified: string | null;
  assessment: Assessment;
  /** Required when assessment is 'hands-on': what was tested, when, on which plan. */
  handsOnNotes?: string;
  alternatives: string[];
  editorial: AiEditorial;
}

const iso = /^\d{4}-\d{2}-\d{2}$/;
const https = (u: string) => {
  try {
    return new URL(u).protocol === 'https:';
  } catch {
    return false;
  }
};

/** Returns a list of problems; empty means valid. Used by tests and the build. */
export function validateAiTool(t: AiTool, all: AiTool[] = []): string[] {
  const p: string[] = [];
  const at = (m: string) => p.push(`${t.slug}: ${m}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.slug)) at('slug must be lower-case kebab-case');
  if (!(t.category in aiCategories)) at(`unknown category ${t.category}`);
  for (const c of t.alsoIn) if (!(c in aiCategories)) at(`unknown alsoIn category ${c}`);
  if (!https(t.website)) at('website must be https');
  if (t.description.length < 40 || t.description.length > 220) at('description must be 40-220 characters');
  for (const s of [...t.sources, ...t.plans.map((x) => x.source)]) {
    if (!https(s.url)) at(`source ${s.url} must be https`);
    if (!iso.test(s.checked)) at(`source ${s.url} needs an ISO checked date`);
  }
  for (const plan of t.plans) {
    if (plan.price !== null && (!Number.isInteger(plan.price) || plan.price < 0)) at(`plan ${plan.name}: price must be a whole number of pence/cents or null`);
  }
  const hasFreePlan = t.plans.some((x) => x.price === 0);
  if (hasFreePlan && t.freePlan === false) at('a plan priced 0 contradicts freePlan: false');
  if (t.assessment === 'hands-on' && !t.handsOnNotes?.trim()) at('hands-on assessment needs handsOnNotes');
  if (t.editorial === 'published') {
    if (!t.lastVerified || !iso.test(t.lastVerified)) at('published records need lastVerified');
    if (t.sources.length === 0) at('published records need at least one official source');
    if (t.features.length === 0) at('published records need at least one confirmed feature');
    if (t.limitations.length === 0) at('published records need at least one limitation');
  }
  const slugs = new Set(all.map((x) => x.slug));
  for (const a of t.alternatives) if (all.length && !slugs.has(a)) at(`alternative ${a} does not exist`);
  if (t.alternatives.includes(t.slug)) at('a tool cannot be its own alternative');
  return p;
}

export { aiTools } from './ai-tools-records.ts';
