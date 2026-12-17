// Structured software product catalogue.
//
// One entry per product (plans live in software-plans.ts and point here by `productId`).
// Rules:
// - `null` means "not confirmed". Never replace an unknown with a guess, 0 or "unlimited".
// - Product-level `facts` apply to every plan of the product unless a plan overrides them.
// - Nothing commercial lives here: affiliate programmes are in affiliate.ts and are never read
//   by the ranking code.

import type { Feature, Job } from './software-plans.ts';

export type VerificationStatus = 'verified' | 'partial' | 'unverified';
export type EditorialStatus = 'draft' | 'research' | 'verification' | 'review' | 'approved' | 'published' | 'update-required';

export interface Product {
  id: string;
  name: string;
  website: string;
  description: string;
  categories: Job[];
  audience: string;
  currency: 'GBP';
  /** A genuinely free plan exists. null = not confirmed. */
  freePlan: boolean | null;
  /** A free trial is offered. null = not confirmed. */
  freeTrial: boolean | null;
  /** Facts that hold for every plan (true / false / null = not confirmed). */
  facts: Partial<Record<Feature, boolean | null>>;
  /** Named integrations confirmed on the provider site. Empty = none recorded yet. */
  integrations: string[];
  securityUrl: string | null;
  privacyUrl: string | null;
  /** Sold to UK customers (UK pricing page exists). */
  ukAvailable: boolean | null;
  pricingSource: string | null;
  /** ISO date of the last check of this entry. */
  lastVerified: string | null;
  verification: VerificationStatus;
  editorial: EditorialStatus;
}

export const products: Product[] = [
  {
    id: 'xero', name: 'Xero', website: 'https://www.xero.com/uk/',
    description: 'Cloud accounting software for small businesses, sole traders and landlords.',
    categories: ['accounting', 'invoicing'], audience: 'Sole traders, landlords and small businesses',
    currency: 'GBP', freePlan: false, freeTrial: null,
    facts: { cloud: true }, integrations: [], securityUrl: null, privacyUrl: null,
    ukAvailable: true, pricingSource: 'https://www.xero.com/uk/pricing-plans/', lastVerified: '2026-12-17',
    verification: 'partial', editorial: 'published',
  },
  {
    id: 'freeagent', name: 'FreeAgent', website: 'https://www.freeagent.com/',
    description: 'Online accounting software for UK freelancers, sole traders and small businesses.',
    categories: ['accounting', 'invoicing'], audience: 'Freelancers, sole traders, small businesses',
    currency: 'GBP', freePlan: null, freeTrial: null,
    facts: { cloud: true }, integrations: [], securityUrl: null, privacyUrl: null,
    ukAvailable: true, pricingSource: 'https://www.freeagent.com/pricing/', lastVerified: '2026-12-17',
    verification: 'partial', editorial: 'published',
  },
  {
    id: 'clear-books', name: 'Clear Books', website: 'https://www.clearbooks.co.uk/',
    description: 'UK online accounting software with plans for sole traders and small businesses.',
    categories: ['accounting', 'invoicing'], audience: 'Sole traders and small businesses',
    currency: 'GBP', freePlan: true, freeTrial: null,
    facts: { cloud: true }, integrations: [], securityUrl: null, privacyUrl: null,
    ukAvailable: true, pricingSource: 'https://www.clearbooks.co.uk/pricing/', lastVerified: '2026-12-17',
    verification: 'partial', editorial: 'published',
  },
  {
    id: 'quickbooks', name: 'QuickBooks', website: 'https://quickbooks.intuit.com/uk/',
    description: 'Accounting software from Intuit with UK plans including one for sole traders.',
    categories: ['accounting', 'invoicing'], audience: 'Sole traders and small businesses',
    currency: 'GBP', freePlan: null, freeTrial: null,
    facts: { cloud: true }, integrations: [], securityUrl: null, privacyUrl: null,
    ukAvailable: true, pricingSource: 'https://quickbooks.intuit.com/uk/pricing/sole-trader/', lastVerified: '2026-12-17',
    verification: 'unverified', editorial: 'published',
  },
  {
    id: 'sage', name: 'Sage Accounting', website: 'https://www.sage.com/en-gb/',
    description: 'Accounting software from Sage for UK small businesses and sole traders.',
    categories: ['accounting', 'invoicing'], audience: 'Sole traders and small businesses',
    currency: 'GBP', freePlan: true, freeTrial: null,
    facts: { cloud: true }, integrations: [], securityUrl: null, privacyUrl: null,
    ukAvailable: true, pricingSource: 'https://www.sage.com/en-gb/pricing/', lastVerified: '2026-12-17',
    verification: 'partial', editorial: 'published',
  },
  {
    id: 'zoho-invoice', name: 'Zoho Invoice', website: 'https://www.zoho.com/uk/invoice/',
    description: 'Free online invoicing software from Zoho.',
    categories: ['invoicing'], audience: 'Freelancers and small businesses',
    currency: 'GBP', freePlan: true, freeTrial: null,
    facts: { cloud: true }, integrations: [], securityUrl: null, privacyUrl: null,
    ukAvailable: null, pricingSource: 'https://zoho.com/invoice/kb/general/invoices-creation-free.html', lastVerified: '2026-12-09',
    verification: 'partial', editorial: 'published',
  },
  {
    id: 'square-appointments', name: 'Square Appointments', website: 'https://squareup.com/gb/en/appointments',
    description: 'Appointment booking and payments software from Square, priced per location.',
    categories: ['booking'], audience: 'Appointment-based businesses',
    currency: 'GBP', freePlan: true, freeTrial: null,
    facts: { cloud: true }, integrations: [], securityUrl: null, privacyUrl: null,
    ukAvailable: true, pricingSource: 'https://squareup.com/gb/en/appointments/pricing', lastVerified: '2026-12-17',
    verification: 'partial', editorial: 'published',
  },
];

export const productById = Object.fromEntries(products.map((p) => [p.id, p])) as Record<string, Product>;
