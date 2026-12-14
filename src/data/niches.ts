// Suggestion niches. To add a new niche (e.g. laptops, broadband, credit cards):
//   1. Add an entry below.
//   2. Add its key to the `niche` enum in src/content.config.ts.
//   3. Write a file in src/content/suggestions/ with `niche: <key>`.
// The hub page, finder filters, nav and footer pick it up automatically.

export type NicheKey = 'cars' | 'mobiles' | 'software';

export interface Niche {
  title: string;
  /** Short label for nav and chips. */
  short: string;
  blurb: string;
  description: string;
  hue: number;
  icon: string;
  /** What the price means, shown next to every price. */
  priceUnit: '' | '/month' | '/year';
  /** Budget slider range and step for the finder. */
  budget: { min: number; max: number; step: number };
  /** Ready-made budget brackets shown as quick buttons. */
  brackets: number[];
  /** Priorities readers can filter by. Product `tags` should use these keys. */
  priorities: Record<string, string>;
  /** The spec rows shown in the comparison table, in order. */
  specRows: string[];
  /** Questions readers ask most, used for planned content on the hub page. */
  planned: string[];
  /** Shown on every suggestion in this niche. */
  notice?: string;
  /** Optional hub page H1 and <title>. Defaults to "<title> suggestions". */
  heading?: string;
}

export const niches: Record<NicheKey, Niche> = {
  cars: {
    title: 'Cars',
    short: 'Cars',
    heading: 'Best cars for your budget: UK buying guides',
    blurb: 'Which car should you buy for your budget, family and commute? Shortlists with pros and cons.',
    description:
      'Car suggestions for UK buyers: the best new and used cars for your budget, with prices, running costs, pros and cons side by side.',
    hue: 12,
    icon: 'M5 16h14M6.5 16l1.4-4.2A2 2 0 019.8 10.5h4.4a2 2 0 011.9 1.3L17.5 16M4 16v2.5h2.5V16m11 0v2.5H20V16M7.5 13.5h.01M16.5 13.5h.01',
    priceUnit: '',
    budget: { min: 10000, max: 40000, step: 500 },
    brackets: [15000, 20000, 25000, 30000],
    priorities: {
      cheap: 'Lowest price',
      electric: 'Electric',
      hybrid: 'Hybrid',
      family: 'Family space',
      city: 'City driving',
      warranty: 'Long warranty',
      tech: 'Safety tech',
    },
    specRows: ['Fuel', 'Power', 'Range / economy', 'Warranty', 'Good to know'],
    planned: [
      'Best used cars under £8,000 for new drivers',
      'Best family SUVs under £30,000',
      'Cheapest cars to insure for 17–25 year olds',
    ],
    notice: 'Prices are manufacturer list prices on the date shown and change often. Check the dealer price, grants and finance terms before you buy.',
  },
  mobiles: {
    title: 'Mobiles',
    short: 'Mobiles',
    heading: 'Best phones for your budget: UK buying guides',
    blurb: 'The best phone for your budget, whether you care most about camera, battery or updates.',
    description:
      'Mobile phone suggestions for UK buyers: the best phones for your budget, compared on camera, battery, updates and value.',
    hue: 222,
    icon: 'M8 3h8a1.5 1.5 0 011.5 1.5v15A1.5 1.5 0 0116 21H8a1.5 1.5 0 01-1.5-1.5v-15A1.5 1.5 0 018 3zm3 15h2',
    priceUnit: '',
    budget: { min: 100, max: 1500, step: 10 },
    brackets: [200, 300, 400, 500, 800],
    priorities: {
      camera: 'Camera',
      battery: 'Battery life',
      updates: 'Long updates',
      gaming: 'Performance',
      value: 'Value',
      compact: 'Compact size',
    },
    specRows: ['Chip', 'Screen', 'Battery', 'Charging', 'Updates'],
    planned: [
      'Best iPhone to buy for your budget',
      'Best phones for older users',
      'Best camera phones under £800',
    ],
    notice: 'Phone prices move every week. We show the lowest price we found from a major UK retailer on the date shown.',
  },
  software: {
    title: 'Business Software',
    short: 'Software',
    heading: 'Business software for UK small businesses',
    blurb: 'Accounting, invoicing and booking software compared on what you will really pay: first-year cost, the regular price after offers, VAT and extra users.',
    description:
      'Business software for UK freelancers and small businesses compared on real costs, features, pros and cons, with dated prices from each provider.',
    hue: 248,
    icon: 'M4 5h16v11H4zM9 20h6M12 16v4M8 9l-2 1.5L8 12m8-3l2 1.5-2 1.5',
    priceUnit: '/month',
    budget: { min: 0, max: 50, step: 1 },
    brackets: [0, 10, 20, 30],
    priorities: {
      free: 'Free plan',
      mtd: 'Making Tax Digital',
      beginner: 'Easy to use',
      mobile: 'Good mobile app',
      integrations: 'Integrations',
      vat: 'VAT returns',
    },
    specRows: ['Plan', 'Regular price', 'Introductory offer', 'Billing', 'Users', 'MTD for Income Tax', 'Bank feeds', 'VAT returns', 'Receipt capture', 'Invoice limit', 'Free option', 'Best feature', 'Watch out for'],
    planned: [
      'Best accounting software for UK freelancers',
      'Best free invoicing software in the UK',
      'Xero vs QuickBooks for UK businesses',
      'Best CRM software for UK small businesses',
      'Best booking software for small businesses',
      'Best software stack for a one-person business',
    ],
    notice: 'Prices exclude VAT unless stated. We show the regular price after any introductory offer, and list the offer separately.',
  },
};

export const nicheKeys = Object.keys(niches) as NicheKey[];

export const formatPrice = (n: number | null | undefined, unit: Niche['priceUnit'] = '') =>
  n === null || n === undefined ? 'Price not confirmed' :
  (n === 0 ? 'Free' : '£' + n.toLocaleString('en-GB', { maximumFractionDigits: n < 100 && n % 1 ? 2 : 0 })) + (n === 0 ? '' : unit);
