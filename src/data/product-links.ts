// Where each product's "Check price" / "Visit" button goes: always the official product or
// retailer page. Whether a link earns a commission is decided only by src/data/affiliate.ts
// (matched by host). This file holds no commercial data and is never read by ranking code.
//
// - Software: the provider's website from products.ts.
// - Phones: the official store, or a UK retailer where we could not confirm an official UK page.
// - `extra` links (e.g. Amazon UK) only appear once their programme is approved and has tracking
//   details; until then they are hidden, so readers never see a link we have no reason to show.
// A `link` in a comparison's front matter overrides the entry here.

import { products } from './products.ts';

export interface ProductLink {
  url: string;
  extra?: { label: string; url: string }[];
}

const amazonSearch = (q: string) => ({ label: 'Search Amazon UK', url: `https://www.amazon.co.uk/s?k=${encodeURIComponent(q).replace(/%20/g, '+')}` });

export const productLinks: Record<string, ProductLink> = {
  ...Object.fromEntries(products.map((p) => [p.id, { url: p.website }])),

  // Phones (best-phones-under-500)
  'pixel-10a': { url: 'https://store.google.com/gb/product/pixel_10a', extra: [amazonSearch('Google Pixel 10a')] },
  'nothing-phone-4a-pro': { url: 'https://www.currys.co.uk/products/nothing-phone-4a-pro-128-gb-black-10298315.html', extra: [amazonSearch('Nothing Phone 4a Pro')] },
  'motorola-edge-60': { url: 'https://www.argos.co.uk/product/7632079', extra: [amazonSearch('Motorola Edge 60')] },
  'oneplus-nord-5': { url: 'https://www.oneplus.com/uk/nord-5', extra: [amazonSearch('OnePlus Nord 5')] },
  'poco-x8-pro-max': { url: 'https://www.mi.com/uk/product/poco-x8-pro-max/', extra: [amazonSearch('Xiaomi Poco X8 Pro Max')] },

  // Cars: no manufacturer runs a publisher programme and we have not confirmed a broker
  // programme, so car comparisons have no product buttons yet.
};

export const linkFor = (id: string): ProductLink | undefined => productLinks[id];
