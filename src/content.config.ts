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
  price: z.number().min(0),
  // e.g. "List price", "Lowest UK retailer price", "+ VAT, monthly billing"
  priceNote: z.string().optional(),
  // One line: who this is the right choice for.
  bestFor: z.string(),
  // Our 0-10 fit score for the question this page answers (not a lab test score).
  score: z.number().min(0).max(10),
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
      affiliate: z.boolean().default(false),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false),
    })
    .refine((d) => d.picks.every((p) => d.products.some((x) => x.id === p.product)), {
      message: 'Every pick must name a product id from products',
    }),
});

export const collections = { posts, suggestions };
