// Plan-level software pricing for the Software Finder and the Software Cost Calculator.
//
// Every price is in pence, exactly as the provider publishes it, with the page it
// came from and the date it was checked. Anything we could not confirm is `null`
// (unknown) and is shown to readers as "not confirmed". Never fill a gap with 0.
// When you re-check a plan, update `checked` only for the facts you looked at.

import type { PlanPrice } from '../lib/pricing.ts';

export type Job = 'accounting' | 'invoicing' | 'booking';
export type Feature =
  // What the software does
  | 'invoices' | 'receipts' | 'mtdIt' | 'vatReturns' | 'onlineBooking' | 'cardPayments'
  // Integrations
  | 'bankFeeds' | 'apiAccess' | 'calendarSync'
  // Security and privacy
  | 'twoFactor' | 'ukEuData' | 'dataExport'
  // Hosting
  | 'cloud' | 'selfHosted';

export type FeatureGroup = 'feature' | 'integration' | 'security' | 'hosting';
export type BusinessType = 'sole-trader' | 'limited-company' | 'partnership';

export const businessTypes: Record<BusinessType, string> = {
  'sole-trader': 'Sole trader or freelancer',
  'limited-company': 'Limited company',
  partnership: 'Partnership',
};

export const jobs: Record<Job, { label: string; blurb: string; guide?: { href: string; label: string } }> = {
  accounting: {
    label: 'Accounting',
    blurb: 'Bookkeeping, bank feeds, tax and Making Tax Digital.',
    guide: { href: '/software/best-accounting-software-for-sole-traders/', label: 'Accounting software comparison' },
  },
  invoicing: { label: 'Invoicing', blurb: 'Create and send invoices and quotes, and track who has paid.' },
  booking: { label: 'Booking', blurb: 'Let clients book appointments online and take payments.' },
};

const ALL: Job[] = ['accounting', 'invoicing', 'booking'];

// Every requirement a reader can set. Plans record true (provider says yes), false (provider
// says no) or leave it out / null (not confirmed). Unconfirmed is never treated as yes.
export const features: Record<Feature, { label: string; jobs: Job[]; group: FeatureGroup }> = {
  invoices: { label: 'Send invoices', jobs: ['accounting', 'invoicing'], group: 'feature' },
  receipts: { label: 'Receipt capture', jobs: ['accounting', 'invoicing'], group: 'feature' },
  mtdIt: { label: 'MTD for Income Tax', jobs: ['accounting'], group: 'feature' },
  vatReturns: { label: 'VAT returns to HMRC', jobs: ['accounting'], group: 'feature' },
  onlineBooking: { label: 'Online booking page', jobs: ['booking'], group: 'feature' },
  cardPayments: { label: 'Take card payments', jobs: ['booking', 'invoicing'], group: 'feature' },
  bankFeeds: { label: 'Bank feeds', jobs: ['accounting'], group: 'integration' },
  apiAccess: { label: 'Public API', jobs: ALL, group: 'integration' },
  calendarSync: { label: 'Calendar sync', jobs: ['booking'], group: 'integration' },
  twoFactor: { label: 'Two-step sign-in', jobs: ALL, group: 'security' },
  ukEuData: { label: 'Data stored in the UK or EU', jobs: ALL, group: 'security' },
  dataExport: { label: 'Export all your data', jobs: ALL, group: 'security' },
  cloud: { label: 'Cloud-hosted (nothing to install)', jobs: ALL, group: 'hosting' },
  selfHosted: { label: 'Can run on your own servers', jobs: ALL, group: 'hosting' },
};

export const featureGroups: Record<FeatureGroup, string> = {
  feature: 'Features',
  integration: 'Integrations',
  security: 'Security and privacy',
  hosting: 'Hosting',
};

export interface Source { title: string; url: string; checked: string }

export interface PriceRecord {
  /** ISO date the price was seen on the provider page. */
  date: string;
  price: number | null;
  promo: { price: number; periods: number } | null;
  pricesIncludeVat: boolean | null;
  source: string | null;
}

export interface SoftwarePlan {
  id: string;
  /** Product id in src/data/products.ts. */
  productId: string;
  product: string;
  plan: string;
  jobs: Job[];
  pricing: PlanPrice;
  /** true = provider page says yes, false = says no, null = not confirmed. */
  features: Partial<Record<Feature, boolean | null>>;
  /** Plain-English limits, each from the source. */
  limits: string[];
  /** Conditions that change the price (e.g. free with a bank account). Not used in totals. */
  conditions?: string;
  sources: Source[];
  /** Where to read the full comparison. */
  guide?: string;
  /** Shown when we could not check this plan. */
  reviewNote?: string;
  /** Business types the provider says the plan is for. Omitted = no restriction published. */
  suitableFor?: BusinessType[];
  /** Every price we have recorded, oldest first. The last entry must match `pricing`. Append, never edit. */
  priceHistory: PriceRecord[];
}

const XERO_SIMPLE: Source = { title: 'Xero UK: Plans for simpler business needs', url: 'https://www.xero.com/uk/pricing-plans/simple-business/', checked: '2026-12-09' };
const XERO: Source = { title: 'Xero UK: Pricing plans', url: 'https://www.xero.com/uk/pricing-plans/', checked: '2026-12-09' };
const FREEAGENT: Source = { title: 'FreeAgent: Pricing', url: 'https://www.freeagent.com/pricing/', checked: '2026-12-09' };
const FREEAGENT_F: Source = { title: 'FreeAgent: Features', url: 'https://www.freeagent.com/features/', checked: '2026-12-09' };
const CLEARBOOKS: Source = { title: 'Clear Books: Pricing', url: 'https://www.clearbooks.co.uk/pricing/', checked: '2026-12-09' };
const FREEAGENT_MTD: Source = { title: 'FreeAgent: Pricing (MTD for Income Tax re-check)', url: 'https://www.freeagent.com/pricing/', checked: '2026-12-13' };
const CLEARBOOKS_MTD: Source = { title: 'Clear Books: Pricing (MTD for Income Tax re-check)', url: 'https://www.clearbooks.co.uk/pricing/', checked: '2026-12-13' };
const QB: Source = { title: 'QuickBooks UK: Sole trader pricing', url: 'https://quickbooks.intuit.com/uk/pricing/sole-trader/', checked: '2026-12-09' };
const SQUARE: Source = { title: 'Square UK: Appointments pricing', url: 'https://squareup.com/gb/en/appointments/pricing', checked: '2026-12-09' };
const ZOHO: Source = { title: 'Zoho Invoice: Is it free?', url: 'https://zoho.com/invoice/kb/general/invoices-creation-free.html', checked: '2026-12-09' };
const SAGE_ST: Source = { title: 'Sage UK: Sage Sole Trader', url: 'https://www.sage.com/en-gb/products/sage-sole-trader/', checked: '2026-12-14' };
const SAGE: Source = { title: 'Sage UK: Pricing', url: 'https://www.sage.com/en-gb/pricing/', checked: '2026-12-14' };
const ACCT = '/software/best-accounting-software-for-sole-traders/';
const MTD = '/software/best-mtd-software-for-sole-traders/';

const plans: Omit<SoftwarePlan, 'priceHistory'>[] = [
  {
    id: 'xero-simple',
    productId: 'xero',
    suitableFor: ['sole-trader'],
    product: 'Xero',
    plan: 'Simple',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'Xero Simple', billing: 'monthly', price: 700, pricesIncludeVat: false, includedSeats: null, promo: { price: 70, periods: 6 } },
    features: { invoices: true, receipts: true, mtdIt: true, vatReturns: false, cardPayments: null },
    limits: ['Quotes and 10 invoices (period not stated on the pricing page)', 'No bill entry', 'No VAT returns', 'For non-VAT-registered sole traders and landlords', 'Auto-reconcile is an optional £3.50 a month add-on'],
    conditions: 'Introductory 90% off for 6 months is for new UK customers.',
    sources: [XERO_SIMPLE],
    guide: `${ACCT}#xero`,
  },
  {
    id: 'xero-ignite',
    productId: 'xero',
    product: 'Xero',
    plan: 'Ignite',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'Xero Ignite', billing: 'monthly', price: 1800, pricesIncludeVat: false, includedSeats: null, promo: { price: 180, periods: 6 } },
    features: { invoices: true, receipts: true, mtdIt: true, vatReturns: true, cardPayments: null },
    limits: ['Quotes and 20 invoices (period not stated on the pricing page)', 'Enter 10 bills', 'Auto-reconcile is an optional £3.50 a month add-on'],
    conditions: 'Introductory 90% off for 6 months needs code DC9062619UK and is for new UK customers.',
    sources: [XERO],
    guide: `${ACCT}#xero`,
  },
  {
    id: 'xero-grow',
    productId: 'xero',
    product: 'Xero',
    plan: 'Grow',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'Xero Grow', billing: 'monthly', price: 3900, pricesIncludeVat: false, includedSeats: null, promo: { price: 390, periods: 6 } },
    features: { invoices: true, receipts: true, mtdIt: true, vatReturns: true, cardPayments: null },
    limits: ['Unlimited invoices and quotes', 'Automated bill entry', 'Payroll for 1 person, then £1.50 per extra person'],
    conditions: 'Introductory 90% off for 6 months needs code DC9062619UK and is for new UK customers.',
    sources: [XERO],
    guide: `${ACCT}#xero`,
  },
  {
    id: 'freeagent-sole-trader-monthly',
    productId: 'freeagent',
    suitableFor: ['sole-trader'],
    product: 'FreeAgent',
    plan: 'Sole trader (monthly)',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'FreeAgent Sole trader, monthly', billing: 'monthly', price: 1900, pricesIncludeVat: false, includedSeats: null, promo: { price: 950, periods: 6 } },
    features: { invoices: true, receipts: true, mtdIt: true, vatReturns: true, cardPayments: null },
    limits: ['10 receipt and bill captures a month; unlimited capture is a £5 a month add-on'],
    conditions: 'Free with a NatWest, RBS or Ulster Bank business current account, or a Mettle account with at least one transaction a month.',
    sources: [FREEAGENT, FREEAGENT_F, FREEAGENT_MTD],
    guide: `${ACCT}#freeagent`,
  },
  {
    id: 'freeagent-sole-trader-annual',
    productId: 'freeagent',
    suitableFor: ['sole-trader'],
    product: 'FreeAgent',
    plan: 'Sole trader (annual)',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'FreeAgent Sole trader, annual', billing: 'annual', price: 19000, pricesIncludeVat: false, includedSeats: null, promo: { price: 9500, periods: 1 } },
    features: { invoices: true, receipts: true, mtdIt: true, vatReturns: true, cardPayments: null },
    limits: ['10 receipt and bill captures a month; unlimited capture is a £5 a month add-on', 'Paid yearly in advance'],
    conditions: 'Free with a NatWest, RBS or Ulster Bank business current account, or a Mettle account with at least one transaction a month.',
    sources: [FREEAGENT, FREEAGENT_F, FREEAGENT_MTD],
    guide: `${ACCT}#freeagent`,
  },
  {
    id: 'clear-books-sole-trader-free',
    productId: 'clear-books',
    suitableFor: ['sole-trader'],
    product: 'Clear Books',
    plan: 'Sole Trader Free',
    jobs: ['accounting'],
    pricing: { name: 'Clear Books Sole Trader Free', free: true, billing: 'monthly', price: 0, pricesIncludeVat: false, includedSeats: null },
    features: { invoices: false, receipts: false, mtdIt: true, vatReturns: false, bankFeeds: false },
    limits: ['No invoicing, receipt scanning or bank feeds: those need the £5 Sole Trader plan', 'No transaction limits', 'Not for VAT-registered businesses'],
    sources: [CLEARBOOKS, CLEARBOOKS_MTD],
    guide: `${ACCT}#clear-books`,
  },
  {
    id: 'clear-books-sole-trader',
    productId: 'clear-books',
    suitableFor: ['sole-trader'],
    product: 'Clear Books',
    plan: 'Sole Trader',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'Clear Books Sole Trader', billing: 'monthly', price: 500, pricesIncludeVat: false, includedSeats: 'unlimited' },
    features: { invoices: true, receipts: true, mtdIt: true, vatReturns: false, bankFeeds: true },
    limits: ['Unlimited users', 'Not for VAT-registered businesses'],
    sources: [CLEARBOOKS, CLEARBOOKS_MTD],
    guide: `${ACCT}#clear-books`,
  },
  {
    id: 'clear-books-sole-trader-plus',
    productId: 'clear-books',
    suitableFor: ['sole-trader'],
    product: 'Clear Books',
    plan: 'Sole Trader Plus',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'Clear Books Sole Trader Plus', billing: 'monthly', price: 1500, pricesIncludeVat: false, includedSeats: null },
    features: { invoices: true, receipts: true, mtdIt: true, vatReturns: true, bankFeeds: true },
    limits: ['For VAT-registered sole traders'],
    sources: [CLEARBOOKS, CLEARBOOKS_MTD],
    guide: `${ACCT}#clear-books`,
  },
  {
    id: 'quickbooks-sole-trader',
    productId: 'quickbooks',
    suitableFor: ['sole-trader'],
    product: 'QuickBooks',
    plan: 'Sole Trader',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'QuickBooks Sole Trader', billing: 'monthly', price: null, pricesIncludeVat: null, includedSeats: null },
    features: { invoices: null, receipts: null, mtdIt: null, vatReturns: false },
    limits: ['No VAT error checker or VAT submission to HMRC on the Sole Trader plan'],
    conditions: 'Advertises 90% off for 6 months, but the monthly price did not load on the pricing page.',
    sources: [QB],
    guide: `${ACCT}#quickbooks`,
    reviewNote: 'Price not shown on the provider page when checked.',
  },
  {
    id: 'sage-sole-trader-free',
    productId: 'sage',
    suitableFor: ['sole-trader'],
    product: 'Sage',
    plan: 'Sole Trader Free',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'Sage Sole Trader Free', free: true, billing: 'monthly', price: 0, pricesIncludeVat: false, includedSeats: null },
    features: { invoices: true, receipts: false, mtdIt: true, vatReturns: false, bankFeeds: true },
    limits: ['5 sales invoices a month', '25 auto-categorised transactions a month', '1 bank account connection', 'Manual receipt entry only (no snap-and-scan)', 'Not for VAT-registered businesses'],
    sources: [SAGE_ST, SAGE],
    guide: `${MTD}#sage`,
  },
  {
    id: 'sage-sole-trader',
    productId: 'sage',
    suitableFor: ['sole-trader'],
    product: 'Sage',
    plan: 'Sole Trader',
    jobs: ['accounting', 'invoicing'],
    pricing: { name: 'Sage Sole Trader', billing: 'monthly', price: 700, pricesIncludeVat: false, includedSeats: null, promo: { price: 70, periods: 3 } },
    features: { invoices: true, receipts: true, mtdIt: true, vatReturns: false, bankFeeds: true },
    limits: ['Unlimited sales invoices and auto-categorised transactions', 'Multiple bank accounts', 'No VAT returns: VAT-registered traders need Accounting Start (£20 a month ex VAT)'],
    conditions: 'Introductory 90% off for 3 months.',
    sources: [SAGE_ST, SAGE],
    guide: `${MTD}#sage`,
  },
  {
    id: 'zoho-invoice',
    productId: 'zoho-invoice',
    product: 'Zoho Invoice',
    plan: 'Free',
    jobs: ['invoicing'],
    pricing: { name: 'Zoho Invoice', free: true, billing: 'monthly', price: 0, pricesIncludeVat: false, includedSeats: null },
    features: { invoices: true, receipts: null, cardPayments: null },
    limits: ['Invoice creation has a usage cap that resets yearly; Zoho does not publish the number on this page'],
    sources: [ZOHO],
  },
  {
    id: 'square-appointments-free',
    productId: 'square-appointments',
    product: 'Square Appointments',
    plan: 'Free',
    jobs: ['booking'],
    pricing: { name: 'Square Appointments Free', free: true, billing: 'monthly', price: 0, pricesIncludeVat: null, includedSeats: 'unlimited' },
    features: { onlineBooking: true, cardPayments: true },
    limits: ['Priced per location', 'No employee limit', 'Card fees: 1.75% in person; 1.4% + 25p online for UK cards'],
    sources: [SQUARE],
  },
  {
    id: 'square-appointments-plus',
    productId: 'square-appointments',
    product: 'Square Appointments',
    plan: 'Plus',
    jobs: ['booking'],
    pricing: { name: 'Square Appointments Plus', billing: 'monthly', price: 2900, pricesIncludeVat: null, includedSeats: 'unlimited' },
    features: { onlineBooking: true, cardPayments: true },
    limits: ['£29 per location per month', 'No employee limit', 'Card fees: 1.6% in person; 1.4% + 25p online for UK cards', 'VAT treatment not stated on the pricing page'],
    sources: [SQUARE],
  },
  {
    id: 'square-appointments-premium',
    productId: 'square-appointments',
    product: 'Square Appointments',
    plan: 'Premium',
    jobs: ['booking'],
    pricing: { name: 'Square Appointments Premium', billing: 'monthly', price: 6900, pricesIncludeVat: null, includedSeats: 'unlimited' },
    features: { onlineBooking: true, cardPayments: true },
    limits: ['£69 per location per month', 'No employee limit', 'Card fees: 1.6% in person; 1.4% + 25p online for UK cards', 'VAT treatment not stated on the pricing page'],
    sources: [SQUARE],
  },
];

// Price history. The first record of each plan is the price as first checked. When a price
// changes, update `pricing` above AND append a record here, so history is never lost.
const history: Record<string, PriceRecord[]> = {};

const initial = (p: Omit<SoftwarePlan, 'priceHistory'>): PriceRecord => ({
  date: p.sources[0]?.checked ?? '2026-12-09',
  price: p.pricing.price,
  promo: p.pricing.promo ?? null,
  pricesIncludeVat: p.pricing.pricesIncludeVat,
  source: p.sources[0]?.url ?? null,
});

export const softwarePlans: SoftwarePlan[] = plans.map((p) => ({ ...p, priceHistory: history[p.id] ?? [initial(p)] }));

/** Plans with a complete, verified single-user price: safe to offer as calculator presets. */
export const presetPlans = softwarePlans.filter((p) => p.sources.length > 0 && (p.pricing.free || (p.pricing.price !== null && p.pricing.pricesIncludeVat !== null)));
