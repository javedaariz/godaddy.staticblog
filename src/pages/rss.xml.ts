import { live } from '../lib/content';
import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { site } from '../data/site';

export async function GET(context: APIContext) {
  const posts = (await getCollection('posts', live)).map((p) => ({ title: p.data.title, description: p.data.summary, pubDate: p.data.updatedDate, link: `/${p.data.category}/${p.id}/` }));
  const suggestions = (await getCollection('suggestions', live)).map((s) => ({ title: s.data.title, description: s.data.summary, pubDate: s.data.updatedDate, link: `/${s.data.niche}/${s.id}/` }));
  const items = [...posts, ...suggestions].sort((a, b) => +b.pubDate - +a.pubDate);
  return rss({
    title: site.name,
    description: site.description,
    site: context.site!,
    items,
    customData: '<language>en-gb</language>',
  });
}
