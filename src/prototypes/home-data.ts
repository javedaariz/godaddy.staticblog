// Shared, genuine content for the three homepage design prototypes (local-only; see astro.config.mjs).
// Everything here is read from the same collections and data files as the live homepage, so the
// prototypes show real comparisons, prices, guides and services. Nothing is invented: no ratings,
// no visitor counts, no review scores that the content does not already publish.
import { getCollection } from 'astro:content';
import { live } from '../lib/content';
import { site, nav, categories } from '../data/site';
import { niches, formatPrice } from '../data/niches';
import { sections } from '../data/sections';
import { softwarePlans, jobs, type Job } from '../data/software-plans';
import { products } from '../data/products';
import { calculate } from '../lib/pricing.ts';
import { gbp, servicePrice } from '../lib/format.ts';

const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

export async function loadHomeData() {
  const suggestions = (await getCollection('suggestions', live)).sort((a, b) => +b.data.updatedDate - +a.data.updatedDate);
  const comparisons = suggestions.map((s) => {
    const n = niches[s.data.niche];
    const top = s.data.products.find((p) => p.id === s.data.picks[0].product)!;
    const prices = s.data.products.map((p) => p.price).filter((x): x is number => x !== null);
    return {
      href: `/${s.data.niche}/${s.id}/`,
      title: s.data.title,
      question: s.data.question,
      description: s.data.description,
      niche: n.title,
      nicheKey: s.data.niche,
      hue: n.hue,
      icon: n.icon,
      budget: s.data.budget.label,
      evidence: s.data.evidence === 'tested' ? 'Hands-on tested' : s.data.evidence === 'partial' ? 'Partly tested' : 'Research-based',
      count: s.data.products.length,
      names: s.data.products.slice(0, 4).map((p) => p.name),
      topLabel: s.data.picks[0].label,
      topName: top.name,
      topPrice: formatPrice(top.price, n.priceUnit),
      range: prices.length ? `${formatPrice(Math.min(...prices), n.priceUnit)} to ${formatPrice(Math.max(...prices), n.priceUnit)}` : null,
      updated: fmt(s.data.updatedDate),
      checked: fmt(s.data.pricesChecked),
    };
  });

  const posts = (await getCollection('posts', live)).sort((a, b) => +b.data.updatedDate - +a.data.updatedDate);
  const articles = posts.map((p) => {
    const c = categories[p.data.category];
    return {
      href: `/${p.data.category}/${p.id}/`,
      title: p.data.title,
      description: p.data.description,
      summary: p.data.summary,
      category: c.title,
      categoryKey: p.data.category,
      hue: c.hue,
      icon: c.icon,
      updated: fmt(p.data.updatedDate),
      iso: p.data.updatedDate.toISOString(),
      minutes: Math.max(1, Math.ceil(words(p.body ?? '') / 220)),
    };
  });
  const aiGuides = articles.filter((a) => sections['ai-tools'].categories.includes(a.categoryKey as never));

  const services = (await getCollection('services', (s) => !s.data.draft))
    .sort((a, b) => a.data.order - b.data.order)
    .map((s) => ({ href: `/services/${s.id}/`, title: s.data.title, summary: s.data.summary, price: servicePrice(s.data.price) }));

  const digital = (await getCollection('digital-products', (p) => !p.data.draft)).sort((a, b) => a.data.order - b.data.order);
  const templates = digital.map((p) => ({
    href: `/templates/${p.id}/`,
    title: p.data.title,
    summary: p.data.summary,
    price: gbp(p.data.price),
    available: p.data.status === 'available',
  }));

  const coverage = (Object.keys(jobs) as Job[]).map((k) => {
    const plans = softwarePlans.filter((p) => p.jobs.includes(k));
    return { key: k, label: jobs[k].label, blurb: jobs[k].blurb, plans: plans.length, priced: plans.filter((p) => calculate(p.pricing, 1, 'ex').complete).length };
  });

  // Catalogue cards: verified facts only (status, free plan where confirmed, pricing source date).
  const catalogue = products.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    category: p.categories.map((c) => jobs[c].label).join(' · '),
    freePlan: p.freePlan,
    verification: p.verification,
    lastVerified: p.lastVerified ? fmt(new Date(p.lastVerified)) : null,
    plans: softwarePlans.filter((pl) => pl.productId === p.id).length,
    website: p.website,
    initial: p.name[0],
  }));

  const categoriesList = [
    { href: '/ai-tools/', title: sections['ai-tools'].title, blurb: 'AI assistants, coding tools and private AI, judged on data handling and real monthly cost.', icon: sections['ai-tools'].icon, hue: 258 },
    { href: '/software/', title: niches.software.title, blurb: 'Accounting, invoicing and booking software compared on what you will really pay.', icon: niches.software.icon, hue: 186 },
    { href: '/automation/', title: sections.automation.title, blurb: 'What to automate first, what it costs and how to keep it reliable.', icon: sections.automation.icon, hue: 36 },
    { href: '/developers/', title: sections.developers.title, blurb: '.NET migration, cloud hosting and architecture decisions for technical teams.', icon: sections.developers.icon, hue: 210 },
    { href: '/mobiles/', title: niches.mobiles.title, blurb: niches.mobiles.blurb, icon: niches.mobiles.icon, hue: niches.mobiles.hue },
    { href: '/cars/', title: niches.cars.title, blurb: niches.cars.blurb, icon: niches.cars.icon, hue: niches.cars.hue },
  ];

  const tools = [
    { href: '/find/?niche=software', title: 'Software Finder', blurb: `Job, budget and team size in; matching plans out, from ${softwarePlans.length} UK plans with dated sources.`, tag: 'Most useful first' },
    { href: '/tools/software-cost-calculator/', title: '12-month software cost calculator', blurb: 'Introductory prices, annual billing, extra users and VAT: first-year total and regular monthly cost.', tag: 'Runs in your browser' },
    { href: '/tools/ai-automation-roi-calculator/', title: 'AI and automation ROI calculator', blurb: 'Whether an automation pays for itself, with time saved kept separate from cash saved.', tag: 'Methodology shown' },
  ];

  // Small search index of real pages for the global search dialog.
  const searchIndex = [
    ...comparisons.map((c) => ({ t: c.title, u: c.href, k: 'Comparison', x: `${c.description} ${c.question} ${c.niche} ${c.names.join(' ')}` })),
    ...articles.map((a) => ({ t: a.title, u: a.href, k: a.category, x: a.description })),
    ...tools.map((t) => ({ t: t.title, u: t.href, k: 'Free tool', x: t.blurb })),
    ...services.map((s) => ({ t: s.title, u: s.href, k: 'Service', x: s.summary })),
    ...nav.map((n) => ({ t: n.label, u: n.href, k: 'Section', x: categoriesList.find((c) => c.href === n.href)?.blurb ?? '' })),
  ];

  return {
    site,
    nav,
    comparisons,
    articles,
    aiGuides,
    aiPlanned: sections['ai-tools'].planned,
    services,
    templates,
    coverage,
    catalogue,
    categoriesList,
    tools,
    searchIndex,
    totalPlans: softwarePlans.length,
    pricedPlans: softwarePlans.filter((p) => calculate(p.pricing, 1, 'ex').complete).length,
    spreadsheet: '/downloads/software-cost-comparison.xlsx',
  };
}

export type HomeData = Awaited<ReturnType<typeof loadHomeData>>;
