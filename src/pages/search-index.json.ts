// Static index for the header search dialog, fetched only when a reader opens search.
// Lists published pages only (same `live` filter as the rest of the site).
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { live } from '../lib/content';
import { nav, categories, categoryKeys } from '../data/site';
import { niches, nicheKeys } from '../data/niches';
import { liveTools, populatedCategories, audienceRoutes } from '../lib/ai-tools';
import { aiCategories } from '../data/ai-tools';

export const GET: APIRoute = async () => {
  const posts = await getCollection('posts', live);
  const suggestions = await getCollection('suggestions', live);
  const services = await getCollection('services', (s) => !s.data.draft);
  const products = await getCollection('digital-products', (p) => !p.data.draft);
  const index = [
    ...suggestions.map((s) => ({ t: s.data.title, u: `/${s.data.niche}/${s.id}/`, k: 'Comparison', x: `${s.data.description} ${s.data.question} ${s.data.products.map((p) => p.name).join(' ')}` })),
    { t: 'Software Finder', u: '/find/?niche=software', k: 'Free tool', x: 'find software budget accounting invoicing booking plans' },
    { t: 'Software directory', u: '/discover/', k: 'Directory', x: 'browse all software plans filter price features accounting invoicing booking catalogue' },
    { t: '12-month software cost calculator', u: '/tools/software-cost-calculator/', k: 'Free tool', x: 'subscription price VAT annual billing users compare' },
    { t: 'AI and automation ROI calculator', u: '/tools/ai-automation-roi-calculator/', k: 'Free tool', x: 'return on investment time saved automation AI' },
    { t: 'AI API cost calculator', u: '/tools/ai-api-cost-calculator/', k: 'Free tool', x: 'api cost price tokens claude gpt openai gemini anthropic google monthly bill' },
    { t: 'AI readiness assessment', u: '/tools/ai-readiness-assessment/', k: 'Free tool', x: 'is my business ready for ai checklist readiness data gdpr' },
    { t: 'Software modernisation assessment', u: '/tools/software-modernisation-assessment/', k: 'Free tool', x: 'legacy application modernise migrate .net framework rewrite' },
    { t: 'Compare AI tools side by side', u: '/compare/', k: 'Free tool', x: 'compare ai tools pricing features data side by side' },
    { t: 'Free AI tools', u: '/ai-tools/free/', k: 'AI tools', x: 'free plan no cost ai tools' },
    // AI tools directory: published tool records, populated categories and audience pages.
    ...liveTools().map((tool) => ({ t: tool.name, u: `/ai-tools/${tool.slug}/`, k: 'AI tool', x: `${tool.provider} ${aiCategories[tool.category].label} ${tool.description}` })),
    ...populatedCategories().map((c) => ({ t: aiCategories[c].label, u: `/ai-tools/categories/${c}/`, k: 'AI tools', x: aiCategories[c].blurb })),
    ...audienceRoutes.map((r) => ({ t: r.title, u: `/ai-tools/${r.slug}/`, k: 'AI tools', x: r.lead })),
    ...posts.map((p) => ({ t: p.data.title, u: `/${p.data.category}/${p.id}/`, k: categories[p.data.category].title, x: `${p.data.description} ${p.data.tags.join(' ')}` })),
    ...services.map((s) => ({ t: s.data.title, u: `/services/${s.id}/`, k: 'Service', x: s.data.summary })),
    ...products.map((p) => ({ t: p.data.title, u: `/templates/${p.id}/`, k: 'Template', x: p.data.summary })),
    ...nav.map((n) => ({ t: n.label, u: n.href, k: 'Section', x: '' })),
    ...nicheKeys.map((k) => ({ t: niches[k].title, u: `/${k}/`, k: 'Section', x: niches[k].blurb })),
    ...categoryKeys.map((k) => ({ t: categories[k].title, u: `/${k}/`, k: 'Guides', x: categories[k].blurb })),
    { t: 'Ask for a suggestion', u: '/ask/', k: 'Page', x: 'question help recommend' },
    { t: 'How we make money', u: '/disclosure/', k: 'Page', x: 'affiliate disclosure commission' },
    { t: 'Editorial policy', u: '/editorial-policy/', k: 'Page', x: 'how we test review score' },
  ];
  const seen = new Set<string>();
  const unique = index.filter((e) => !seen.has(e.u) && seen.add(e.u));
  return new Response(JSON.stringify(unique), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
