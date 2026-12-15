// llms.txt (experimental, https://llmstxt.org): a plain Markdown map of the site's main
// sections and published pages for AI assistants. Not a ranking signal; generated from the same
// data as the pages, so it never lists anything unpublished.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { live } from '../lib/content';
import { site } from '../data/site';
import { liveTools } from '../lib/ai-tools.ts';

export const GET: APIRoute = async () => {
  const abs = (p: string) => new URL(p, site.url).href;
  const posts = await getCollection('posts', live);
  const suggestions = await getCollection('suggestions', live);
  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description} UK English, prices in the currency each provider publishes, every fact linked to an official source with the date it was checked. Owned by Inclusive Inventions Limited.`,
    '',
    'Research-based unless a page says it was tested hands-on. We do not publish ratings without hands-on evidence. Affiliate links are labelled "Ad" and never affect rankings.',
    '',
    '## Tools and directories',
    `- [AI tools directory](${abs('/ai-tools/')}): AI tools with confirmed features, plans and limitations`,
    `- [Compare AI tools](${abs('/compare/')}): side-by-side comparison of up to four tools`,
    `- [Software Finder](${abs('/find/?niche=software')}): business software matched to budget and requirements`,
    `- [Free calculators](${abs('/tools/')}): software cost and AI automation ROI calculators`,
    '',
    '## AI tools',
    ...liveTools().map((t) => `- [${t.name}](${abs(`/ai-tools/${t.slug}/`)}): ${t.description}`),
    '',
    '## Comparisons',
    ...suggestions.map((s) => `- [${s.data.title}](${abs(`/${s.data.niche}/${s.id}/`)}): ${s.data.summary}`),
    '',
    '## Guides',
    ...posts.map((p) => `- [${p.data.title}](${abs(`/${p.data.category}/${p.id}/`)})`),
    '',
    '## Policies',
    `- [Editorial policy](${abs('/editorial-policy/')})`,
    `- [How we make money](${abs('/disclosure/')})`,
    `- [Privacy policy](${abs('/privacy/')})`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
