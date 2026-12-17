// Affiliate programme registry: THE ONE PLACE TO PASTE YOUR AFFILIATE IDS.
// (PUBLIC repository: public-safe data only. Tracking IDs are public anyway, they appear in links.)
//
// Never add commission rates, payout terms, dashboard logins or private notes here.
// Those stay in the affiliate network dashboards. Nothing in this file may influence
// recommendation rankings or review scores (a test checks the ranking code cannot import it).
//
// Until a programme is approved AND has tracking details, every link to that provider is an
// ordinary link to the official page. Nothing else needs changing.
//
// When a programme approves you, edit its entry below:
//   1. status: 'approved'
//   2. lastVerified: today's date, e.g. '2027-01-15' (the date you read and accepted the terms)
//   3. tracking: paste ONE of these from the network dashboard:
//        { link: 'https://xero.partnerlinks.io/abc123' }                  a plain tracking link
//        { link: 'https://www.awin1.com/cread.php?awinmid=1599&awinaffid=123456&ued={url}' }
//                                                                          a deep link ({url} = our page's link)
//        { param: 'tag', value: 'yourtag-21' }                            Amazon Associates tag
//   4. Check network, channels (must include 'website') and termsUrl still match the terms you accepted.
// The build then switches every link for that provider to the tracked link, adds
// rel="sponsored nofollow", an "Ad" label and the page disclosure. It refuses a programme that is
// approved but missing any of these, or whose terms were last checked over a year ago.
// Full guide: docs/monetisation-setup.md, section 6.

import type { Programme } from '../lib/outbound.ts';

type Seed = Pick<Programme, 'id' | 'name' | 'network' | 'hosts' | 'products'> & Partial<Programme>;

const entry = (p: Seed): Programme => ({
  status: 'not-applied',
  channels: ['website'],
  termsUrl: null,
  lastVerified: null,
  joinUrl: null,
  tracking: null,
  ...p,
});

export const programmes: Programme[] = [
  // ---------- Business software ----------
  entry({
    id: 'xero', name: 'Xero', network: 'PartnerStack', hosts: ['xero.com'], products: ['xero'],
    joinUrl: 'https://www.xero.com/uk/affiliate-program/', termsUrl: 'https://www.xero.com/uk/affiliate-program/',
    tracking: null, // e.g. { link: 'https://xero.partnerlinks.io/YOURCODE' }
  }),
  entry({
    id: 'sage', name: 'Sage', network: 'Impact', hosts: ['sage.com'], products: ['sage'],
    joinUrl: 'https://www.sage.com/en-gb/support/affiliate-programme/', termsUrl: 'https://www.sage.com/en-gb/support/affiliate-programme/',
    tracking: null, // e.g. { link: 'https://sage.pxf.io/c/YOURID/XXXX/YYYY?u={url}' }
  }),
  entry({
    id: 'clear-books', name: 'Clear Books', network: 'Impact', hosts: ['clearbooks.co.uk'], products: ['clear-books'],
    joinUrl: 'https://www.clearbooks.co.uk/affiliate-partner-programme', termsUrl: 'https://www.clearbooks.co.uk/affiliate-partner-programme',
    tracking: null,
  }),
  entry({
    id: 'zoho', name: 'Zoho', network: 'Direct', hosts: ['zoho.com'], products: ['zoho-invoice'],
    joinUrl: 'https://www.zoho.com/affiliate/', termsUrl: 'https://www.zoho.com/affiliate/faq.html',
    tracking: null, // paste the Zoho Invoice link from the Zoho affiliate dashboard; add its host to hosts if it is not zoho.com
  }),
  entry({
    id: 'square', name: 'Square', network: 'Impact', hosts: ['squareup.com', 'square.com', 'prf.hn'], products: ['square-appointments'],
    joinUrl: 'https://squareup.com/gb/en/affiliate', termsUrl: 'https://squareup.com/gb/en/legal/general/affiliate',
    tracking: null,
  }),
  // FreeAgent: only a customer refer-a-friend scheme (account discount, no cash) that bans sharing
  // codes in paid publications or ads. No publisher programme found as of 2026-12-10.
  entry({ id: 'freeagent', name: 'FreeAgent', network: null, channels: [], hosts: ['freeagent.com'], products: ['freeagent'] }),
  // QuickBooks: Intuit's affiliate programme requires a US business and bank account. No UK
  // publisher programme found as of 2026-12-10.
  entry({ id: 'quickbooks', name: 'QuickBooks UK', network: null, channels: [], hosts: ['quickbooks.intuit.com', 'intuit.com'], products: ['quickbooks'] }),

  // ---------- Automation platforms (no catalogue products yet; listed so links are recognised) ----------
  entry({
    id: 'make', name: 'Make', network: 'Direct', hosts: ['make.com'], products: [],
    joinUrl: 'https://help.make.com/affiliate-program', termsUrl: 'https://help.make.com/affiliate-program',
    tracking: null, // e.g. { param: 'pc', value: 'yourcode' }
  }),
  entry({
    id: 'n8n', name: 'n8n Cloud', network: 'PartnerStack', hosts: ['n8n.io'], products: [],
    joinUrl: 'https://n8n.io/affiliates', termsUrl: 'https://n8n.io/affiliates',
    tracking: null,
  }),
  // Zapier: no public affiliate programme (Zapier staff, January 2025).
  entry({ id: 'zapier', name: 'Zapier', network: null, channels: [], hosts: ['zapier.com'], products: [] }),

  // ---------- AI tools (directory pages link to these hosts) ----------
  // ElevenLabs: publisher programme on PartnerStack, checked on elevenlabs.io/affiliate on 2026-12-17.
  entry({
    id: 'elevenlabs', name: 'ElevenLabs', network: 'PartnerStack', hosts: ['elevenlabs.io'], products: [],
    joinUrl: 'https://elevenlabs.io/affiliate', termsUrl: 'https://elevenlabs.io/affiliates-terms',
    tracking: null,
  }),
  // Notion: PartnerStack programme, but "currently not accepting new affiliates" (2026-12-17).
  entry({ id: 'notion', name: 'Notion', network: 'PartnerStack', channels: [], hosts: ['notion.com'], products: [] }),

  // ---------- Phones and retailers ----------
  entry({
    id: 'amazon-uk', name: 'Amazon UK', network: 'Amazon Associates', hosts: ['amazon.co.uk'], products: [],
    joinUrl: 'https://affiliate-program.amazon.co.uk/', termsUrl: 'https://affiliate-program.amazon.co.uk/gp/associates/agreement',
    tracking: null, // e.g. { param: 'tag', value: 'yourtag-21' }
  }),
  entry({
    id: 'currys', name: 'Currys', network: 'Awin', hosts: ['currys.co.uk'], products: ['nothing-phone-4a-pro'],
    joinUrl: 'https://ui.awin.com/merchant-profile/1599', termsUrl: 'https://ui.awin.com/merchant-profile-terms/1599',
    tracking: null, // e.g. { link: 'https://www.awin1.com/cread.php?awinmid=1599&awinaffid=YOURID&ued={url}' }
  }),
  entry({
    id: 'nothing', name: 'Nothing', network: 'Awin', hosts: ['nothing.tech'], products: [],
    joinUrl: 'https://ui.awin.com/merchant-profile/48013', termsUrl: 'https://ui.awin.com/merchant-profile/48013',
    tracking: null,
  }),
  entry({
    id: 'xiaomi', name: 'Xiaomi UK', network: 'Awin', hosts: ['mi.com'], products: ['poco-x8-pro-max'],
    joinUrl: 'https://ui.awin.com/merchant-profile/23680', termsUrl: 'https://ui.awin.com/merchant-profile/23680',
    tracking: null, // e.g. { link: 'https://www.awin1.com/cread.php?awinmid=23680&awinaffid=YOURID&ued={url}' }
  }),
  entry({
    id: 'oneplus', name: 'OnePlus UK', network: 'Impact', hosts: ['oneplus.com'], products: ['oneplus-nord-5'],
    joinUrl: 'https://www.oneplus.com/uk/affiliate-program', termsUrl: 'https://www.oneplus.com/uk/affiliate-program',
    tracking: null,
  }),
  entry({ id: 'motorola', name: 'Motorola UK', network: 'Impact', hosts: ['motorola.com', 'motorola.co.uk'], products: [] }),
  entry({ id: 'argos', name: 'Argos', network: null, channels: [], hosts: ['argos.co.uk'], products: ['motorola-edge-60'] }),
  // Google Store: only a Pixel owner refer-a-friend scheme, no publisher programme. Links stay plain.
];
