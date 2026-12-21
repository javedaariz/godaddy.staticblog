import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { statuses } from './lib/editorial';
import { reviewCategories, criteriaFor } from './data/scoring';

// Editorial lifecycle shared by posts, suggestions and reviews (see src/lib/editorial.ts).
// Old files without `status` are treated as published.
const lifecycle = {
  status: z.enum(statuses).default('published'),
  /** Date the page must be re-checked by. Shown in the content freshness report. */
  reviewBy: z.coerce.date().optional(),
  /** Short note shown on the page while status is needs-update. */
  updateNote: z.string().optional(),
};

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().max(70, 'Keep titles under 70 characters so they are not cut off in search'),
    description: z.string().min(70).max(160),
    // Answer-first: the 2-3 sentence direct answer shown at the top of every article.
    summary: z.string().min(60, 'Write a 2-3 sentence direct answer'),
    category: z.enum(['freelancer-finance', 'money', 'tech-ai', 'remote-work', 'health', 'learn']),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    sources: z.array(z.object({ title: z.string(), url: z.string().url() })).default([]),
    // 'no' shows a "not hands-on tested" label on list/overview posts.
    handsOn: z.enum(['yes', 'no', 'na']).default('na'),
    affiliate: z.boolean().default(false),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    /** Writing template used (docs/content-templates/). */
    type: z.enum(['guide', 'news', 'pricing-guide', 'tutorial', 'case-study', 'developer-tutorial', 'architecture-guide']).default('guide'),
    ...lifecycle,
  }),
});

// Suggestions: "which one should I pick?" comparisons. One file = one reader question.
const product = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and hyphens'),
  name: z.string(),
  // null = price not confirmed. Never use 0 for unknown; 0 means genuinely free.
  price: z.number().min(0).nullable(),
  // e.g. "List price", "Lowest UK retailer price", "+ VAT, monthly billing"
  priceNote: z.string().optional(),
  // One line: who this is the right choice for.
  bestFor: z.string(),
  // Our 0-10 fit score for the question this page answers (not a lab test score).
  // Optional: publish only when the evidence supports every scoring criterion.
  score: z.number().min(0).max(10).optional(),
  // Links to plan-level pricing in src/data/software-plans.ts (software only).
  planIds: z.array(z.string()).default([]),
  // Citations for this product's facts.
  sources: z.array(z.object({ title: z.string(), url: z.string().url(), checked: z.coerce.date().optional() })).default([]),
  // Facts we could not verify, shown as "needs review".
  review: z.array(z.string()).default([]),
  verdict: z.string(),
  tags: z.array(z.string()).default([]),
  specs: z.record(z.string(), z.string()).default({}),
  pros: z.array(z.string()).min(1),
  cons: z.array(z.string()).min(1),
  // Official product page. Optional: defaults to the entry in src/data/product-links.ts.
  link: z.string().url().optional(),
  // auto (default): becomes a paid link only when its programme in src/data/affiliate.ts is
  // approved and has tracking details (then rel="sponsored nofollow" and an "Ad" label).
  // official: never paid. affiliate: must be paid, the build fails otherwise.
  linkType: z.enum(['auto', 'official', 'affiliate']).default('auto'),
});

const suggestions = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/suggestions' }),
  schema: z
    .object({
      title: z.string().max(70, 'Keep titles under 70 characters so they are not cut off in search'),
      description: z.string().min(70).max(160),
      niche: z.enum(['cars', 'mobiles', 'software']),
      // The reader's question, in their words. Shown as the page's opening line.
      question: z.string(),
      summary: z.string().min(60, 'Write a 2-3 sentence direct answer'),
      budget: z.object({ max: z.number(), label: z.string() }),
      // What we weighed, shown as chips: "Price", "Running costs"...
      criteria: z.array(z.string()).min(2),
      products: z.array(product).min(2),
      // Headline recommendations: "Best overall" -> product id.
      picks: z.array(z.object({ label: z.string(), product: z.string() })).min(1),
      faqs: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date(),
      pricesChecked: z.coerce.date(),
      sources: z.array(z.object({ title: z.string(), url: z.string().url() })).default([]),
      handsOn: z.enum(['yes', 'no']).default('no'),
      // research = desk research only; partial = some trial tasks done; tested = all tasks done.
      evidence: z.enum(['research', 'partial', 'tested']).optional(),
      // Reproducible weighted scoring. A total is only shown when every criterion has a score.
      scoring: z
        .object({
          criteria: z.array(z.object({ key: z.string(), label: z.string(), weight: z.number(), how: z.string() })),
          scores: z.record(z.string(), z.record(z.string(), z.number().min(0).max(10))).default({}),
        })
        .optional(),
      // Hands-on trial log. Never fill in a task that was not actually done.
      testing: z
        .object({
          protocol: z.string(),
          persona: z.string(),
          runs: z.array(
            z.object({
              product: z.string(),
              plan: z.string().nullable(),
              date: z.coerce.date().nullable(),
              access: z.string(),
              tasks: z.array(
                z.object({
                  task: z.string(),
                  status: z.enum(['done', 'not-started', 'blocked', 'not-available']),
                  outcome: z.string().optional(),
                  screenshots: z.array(z.object({ src: z.string(), alt: z.string(), caption: z.string() })).default([]),
                }),
              ),
            }),
          ),
        })
        .optional(),
      affiliate: z.boolean().default(false),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false),
      /** Writing template used (docs/content-templates/). */
      type: z.enum(['comparison', 'best-of', 'alternatives']).default('comparison'),
      ...lifecycle,
    })
    .refine((d) => d.picks.every((p) => d.products.some((x) => x.id === p.product)), {
      message: 'Every pick must name a product id from products',
    }),
});

// Single-product reviews. A score is only shown when evidence is hands-on and every
// criterion of the category's methodology is scored (src/lib/review-score.ts).
const reviewTask = z.object({
  task: z.string(),
  status: z.enum(['done', 'not-started', 'blocked', 'not-available']),
  outcome: z.string().optional(),
});
const reviews = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/reviews' }),
  schema: z
    .object({
      title: z.string().max(70),
      description: z.string().min(70).max(160),
      summary: z.string().min(60, 'Write a 2-3 sentence direct answer'),
      /** Product name as the provider writes it. */
      product: z.string(),
      /** Catalogue id in src/data/products.ts, when the product is in the catalogue. */
      productId: z.string().optional(),
      category: z.enum(reviewCategories),
      verdict: z.string(),
      bestFor: z.string(),
      notFor: z.string(),
      pros: z.array(z.string()).min(1),
      cons: z.array(z.string()).min(1),
      evidence: z.object({
        /** hands-on = every trial task done; partial = some; research = desk research; pending = not yet verified. */
        level: z.enum(['hands-on', 'partial', 'research', 'pending']),
        /** Plan or edition we used or researched. null = not confirmed. */
        plan: z.string().nullable(),
        /** How we got access, e.g. "Free trial, own account". Never a supplier-provided account without saying so. */
        access: z.string().nullable(),
        testedFrom: z.coerce.date().nullable().default(null),
        testedTo: z.coerce.date().nullable().default(null),
        tasks: z.array(reviewTask).default([]),
      }),
      /** 0-10 per criterion key of the category's methodology. */
      scores: z.record(z.string(), z.number().min(0).max(10)).default({}),
      pricesChecked: z.coerce.date(),
      sources: z.array(z.object({ title: z.string(), url: z.string().url() })).min(1),
      link: z.string().url().optional(),
      linkType: z.enum(['auto', 'official', 'affiliate']).default('auto'),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date(),
      ...lifecycle,
    })
    .refine((d) => Object.keys(d.scores).every((k) => criteriaFor(d.category).some((c) => c.key === k)), {
      message: "Score keys must match the category's criteria in src/data/scoring.ts",
    })
    .refine((d) => d.evidence.level !== 'hands-on' || (d.evidence.testedFrom && d.evidence.tasks.length > 0 && d.evidence.tasks.every((t) => t.status === 'done')), {
      message: 'hands-on evidence needs a test date and every task done',
    })
    .refine((d) => !['research', 'pending'].includes(d.evidence.level) || d.evidence.tasks.every((t) => t.status !== 'done'), {
      message: 'research or pending evidence cannot list completed test tasks',
    }),
});

// Consulting services. Prices are configurable here; the page shows exactly what is entered.
// Fees are not published at the moment: every service uses `amount: null` ("Priced on request").
const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: z.object({
    title: z.string().max(70),
    description: z.string().min(70).max(160),
    /** One-sentence outcome shown on cards. */
    summary: z.string().min(40),
    order: z.number().default(100),
    /** Price in whole pounds. null = priced on request. `from` shows "From £x". */
    price: z.object({ amount: z.number().int().positive().nullable(), from: z.boolean().default(false) }),
    /** Realistic timeline, e.g. "Report within 5 working days of the call". */
    timeline: z.string(),
    format: z.string(),
    forWho: z.array(z.string()).min(1),
    scope: z.array(z.string()).min(1),
    deliverables: z.array(z.string()).min(1),
    exclusions: z.array(z.string()).min(1),
    /** Related site sections, used for cross-links. */
    sections: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

// Templates and digital products. A product can only be bought when status is
// 'available', which requires a hosted checkout URL, licence and refund terms.
const digitalProducts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/digital-products' }),
  schema: z
    .object({
      title: z.string().max(70),
      description: z.string().min(70).max(160),
      summary: z.string().min(40),
      order: z.number().default(100),
      /** proposed = idea with a planned price; in-progress = being written; available = on sale. */
      status: z.enum(['proposed', 'in-progress', 'available', 'retired']),
      /** Whole pounds. For proposed/in-progress products this is the planned price. */
      price: z.number().positive(),
      audience: z.array(z.string()).min(1),
      /** What the product will contain. For unfinished products this is the plan, labelled as such. */
      contents: z.array(z.string()).min(1),
      format: z.string(),
      /** Hosted checkout page (merchant of record). Only for status 'available'. */
      checkoutUrl: z.string().url().optional(),
      licence: z.string().optional(),
      refunds: z.string().optional(),
      sampleUrl: z.string().optional(),
      updates: z.array(z.object({ date: z.coerce.date(), note: z.string() })).default([]),
      draft: z.boolean().default(false),
    })
    .refine((d) => d.status !== 'available' || (d.checkoutUrl && d.licence && d.refunds), {
      message: 'An available product needs checkoutUrl, licence and refunds',
    })
    .refine((d) => d.status === 'available' || !d.checkoutUrl, {
      message: 'Only an available product may have a checkoutUrl',
    }),
});

export const collections = { posts, suggestions, reviews, services, 'digital-products': digitalProducts };
