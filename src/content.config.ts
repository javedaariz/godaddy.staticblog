import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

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
  link: z.string().url().optional(),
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
    })
    .refine((d) => d.picks.every((p) => d.products.some((x) => x.id === p.product)), {
      message: 'Every pick must name a product id from products',
    }),
});

export const collections = { posts, suggestions };
