import { live } from '../lib/content';
import { getCollection } from 'astro:content';
import { niches, type NicheKey } from './niches';

export interface FinderItem {
  name: string;
  niche: NicheKey;
  price: number;
  score: number;
  bestFor: string;
  tags: string[];
  url: string;
  from: string;
  pick?: string;
}

/** Every product from every published suggestion, flattened for the budget finder. */
export async function finderItems(only?: NicheKey): Promise<FinderItem[]> {
  const all = await getCollection('suggestions', (s) => live(s) && (!only || s.data.niche === only));
  return all.flatMap((s) =>
    s.data.products.filter((p) => p.price !== null && p.score !== undefined).map((p) => ({
      name: p.name,
      niche: s.data.niche,
      price: p.price!,
      score: p.score!,
      bestFor: p.bestFor,
      tags: p.tags.filter((t) => t in niches[s.data.niche].priorities),
      url: `/${s.data.niche}/${s.id}/#${p.id}`,
      from: s.data.title,
      pick: s.data.picks.find((k) => k.product === p.id)?.label,
    })),
  );
}
