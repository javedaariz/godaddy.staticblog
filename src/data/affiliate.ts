// Affiliate programme registry (PUBLIC repository: public-safe data only).
//
// Never add commission rates, payout terms, dashboard logins or private notes here.
// Those stay in the affiliate network dashboards. Nothing in this file may influence
// recommendation rankings or review scores.
//
// To switch a provider's links to affiliate links once a programme approves you:
//   1. Set status: 'approved', network, channels (must include 'website'), termsUrl and
//      lastVerified. The build refuses affiliate links for a programme missing any of these,
//      or whose terms were last checked over a year ago (programmeIssues in lib/outbound.ts).
//   2. Add the tracking host the network gives you to `hosts`.
//   3. In the comparison front matter set the product's `link` to the tracking URL and
//      `linkType: affiliate`. The build fails if the programme is not approved.

import type { Programme } from '../lib/outbound.ts';

const notApplied = (id: string, name: string, hosts: string[], products: string[]): Programme => ({
  id,
  name,
  network: null,
  status: 'not-applied',
  channels: [],
  hosts,
  termsUrl: null,
  lastVerified: null,
  products,
});

export const programmes: Programme[] = [
  notApplied('xero', 'Xero', ['xero.com'], ['xero']),
  notApplied('freeagent', 'FreeAgent', ['freeagent.com'], ['freeagent']),
  notApplied('quickbooks', 'QuickBooks UK', ['quickbooks.intuit.com', 'intuit.com'], ['quickbooks']),
  notApplied('sage', 'Sage', ['sage.com'], ['sage']),
  notApplied('clear-books', 'Clear Books', ['clearbooks.co.uk'], ['clear-books']),
  notApplied('zoho', 'Zoho', ['zoho.com'], ['zoho-invoice']),
  notApplied('square', 'Square', ['squareup.com'], ['square-appointments']),
  // Automation platforms: no products in the catalogue yet; listed so outbound links are recognised.
  notApplied('make', 'Make', ['make.com'], []),
  notApplied('zapier', 'Zapier', ['zapier.com'], []),
  notApplied('n8n', 'n8n Cloud', ['n8n.io'], []),
];
