import { analyticsConfig } from '../lib/analytics.ts';
import { safeFormAction } from '../lib/forms.ts';

export const site = {
  name: 'Suggestions Blog',
  /** Brand positioning line. */
  slogan: 'Smarter Software. Better Business.',
  tagline: 'Find the right software for your business and budget',
  url: 'https://www.suggestionsblog.co.uk',
  description:
    'Practical AI tools, business software, independent comparisons and free calculators for UK businesses and technology professionals.',
  // EDIT: shown on every article. Do not add credentials you do not hold.
  // Published as a team byline: no personal names or details on the site (owner's request, 17 Dec 2026).
  author: {
    slug: 'editorial-team',
    name: 'Suggestions Blog editorial team',
    role: 'Research and editorial',
    bio: 'The Suggestions Blog editorial team researches each topic from official UK sources, provider pages, manufacturer data and expert reviews, and explains it in plain English. The team does not give regulated financial, accounting or medical advice.',
  },
  // EDIT: add your email-list provider form action to switch the sign-up on.
  // Example (Buttondown): https://buttondown.com/api/emails/embed-subscribe/YOUR-NAME
  newsletterAction: safeFormAction(import.meta.env.PUBLIC_NEWSLETTER_ACTION),
  // EDIT: set PUBLIC_NEWSLETTER_DOUBLE_OPT_IN=true only after turning on double opt-in
  // (confirmation email) in the provider. The sign-up stays hidden until both are set.
  // EDIT: provider name shown in the privacy policy, e.g. "Buttondown".
  newsletterProvider: (import.meta.env.PUBLIC_NEWSLETTER_PROVIDER ?? '').trim(),
  newsletterDoubleOptIn: import.meta.env.PUBLIC_NEWSLETTER_DOUBLE_OPT_IN === 'true',
  // EDIT: form endpoint for template waiting lists (often the newsletter provider with a tag,
  // or a form service). Empty = no waiting-list form on template pages.
  waitlistAction: safeFormAction(import.meta.env.PUBLIC_WAITLIST_ACTION),
  // EDIT: form service endpoint that emails a reader their Software Finder or cost calculator
  // result (set up an autoresponse in the service). Only the public https endpoint goes here.
  // Empty = no "Email me this result" form; copy link and print still work.
  resultsEmailAction: safeFormAction(import.meta.env.PUBLIC_RESULTS_EMAIL_ACTION),
  contactEmail: import.meta.env.PUBLIC_CONTACT_EMAIL ?? '',
  // EDIT: form service URL for the "Ask for a suggestion" form (Formspree, Basin, Getform...).
  // If empty, the form opens the reader's email app addressed to contactEmail instead.
  askAction: import.meta.env.PUBLIC_ASK_ACTION ?? '',
  // EDIT: form service URL for consulting enquiries (Formspree, Basin, Tally...). Only the
  // public endpoint goes here. Empty = enquiries fall back to email (contactEmail), or the
  // form is hidden on the live site if that is empty too.
  enquiryAction: import.meta.env.PUBLIC_ENQUIRY_ACTION ?? '',
  // EDIT: public form endpoint that emails the comparison spreadsheet (see README:
  // "Spreadsheet by email"). Only the endpoint URL goes here, never an API key.
  // Empty = the spreadsheet is offered as a direct download only.
  spreadsheetAction: import.meta.env.PUBLIC_SPREADSHEET_FORM_ACTION ?? '',
  // EDIT: add your profile URLs. Empty ones are hidden.
  social: { x: '', linkedin: '', youtube: '', pinterest: '' } as Record<string, string>,
  // Cookieless analytics (Plausible, Cloudflare Web Analytics or the self-hosted panel). null = nothing loads.
  analytics: analyticsConfig({
    PUBLIC_ANALYTICS_PROVIDER: import.meta.env.PUBLIC_ANALYTICS_PROVIDER,
    PUBLIC_PLAUSIBLE_DOMAIN: import.meta.env.PUBLIC_PLAUSIBLE_DOMAIN,
    PUBLIC_PLAUSIBLE_SRC: import.meta.env.PUBLIC_PLAUSIBLE_SRC,
    PUBLIC_CF_BEACON_TOKEN: import.meta.env.PUBLIC_CF_BEACON_TOKEN,
    PUBLIC_ANALYTICS_ENDPOINT: import.meta.env.PUBLIC_ANALYTICS_ENDPOINT,
  }),
  pinterestVerify: 'e4525099fb465cac17cda4419420ba63',
};

export type CategoryKey = 'freelancer-finance' | 'money' | 'tech-ai' | 'remote-work' | 'health' | 'learn';

export const categories: Record<
  CategoryKey,
  { title: string; blurb: string; description: string; hue: number; notice: 'finance' | 'health' | null; icon: string }
> = {
  'freelancer-finance': {
    title: 'Freelancer Finance',
    blurb: 'Making Tax Digital, Self Assessment and running a sole-trader business.',
    description:
      'UK tax and money guides for freelancers and sole traders: Making Tax Digital deadlines, Self Assessment, bookkeeping and selling online.',
    hue: 168,
    notice: 'finance',
    icon: 'M4 19h16M6 16V9m6 7V5m6 11v-6',
  },
  money: {
    title: 'Money & Savings',
    blurb: 'ISAs, savings tax and everyday money habits, with UK dates and limits.',
    description: 'UK money guides: ISA limits, tax on savings interest, budgeting and saving, kept up to date after each Budget.',
    hue: 152,
    notice: 'finance',
    icon: 'M12 3v18M16 7.5C15 6.5 13.7 6 12 6c-2 0-3.5 1-3.5 2.6S10 11 12 11.5s3.5 1 3.5 2.9S14 18 12 18c-1.8 0-3.2-.6-4.2-1.6',
  },
  'tech-ai': {
    title: 'Tech & AI',
    blurb: 'Tools, AI and workflows that save a freelancer real time.',
    description: 'Practical guides to AI and software for freelancers and remote workers, with named workflows instead of long tool lists.',
    hue: 258,
    notice: null,
    icon: 'M8 9l-4 3 4 3m8-6l4 3-4 3m-5-9l-2 12',
  },
  'remote-work': {
    title: 'Remote Work',
    blurb: 'Your rights, how to ask for flexibility, and working well from home.',
    description: 'UK remote and flexible working: your rights, how to make a request, and how to work well away from the office.',
    hue: 28,
    notice: null,
    icon: 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  },
  health: {
    title: 'Health & Wellbeing',
    blurb: 'Everyday habits and food, with NHS-sourced facts.',
    description: 'General health and wellbeing guides for busy people, based on NHS information. Not medical advice.',
    hue: 350,
    notice: 'health',
    icon: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
  },
  learn: {
    title: 'Learn',
    blurb: 'Upskilling online and staying motivated, for freelancers.',
    description: 'How to learn new skills online and keep going, with a focus on upskilling for freelancers and remote workers.',
    hue: 205,
    notice: null,
    icon: 'M2 9l10-5 10 5-10 5zM6 11.5V16c0 1.2 2.7 2.5 6 2.5s6-1.3 6-2.5v-4.5',
  },
};

export const categoryKeys = Object.keys(categories) as CategoryKey[];

// Primary navigation (Phase 1 information architecture). Keep to these eight sections.
export const nav = [
  { href: '/ai-tools/', label: 'AI Tools' },
  { href: '/software/', label: 'Business Software' },
  { href: '/automation/', label: 'Automation' },
  { href: '/comparisons/', label: 'Comparisons' },
  { href: '/tools/', label: 'Free Tools' },
  { href: '/developers/', label: 'Developer Hub' },
  { href: '/templates/', label: 'Templates' },
  { href: '/services/', label: 'Services' },
];

/** Header call to action. */
export const headerCta = { href: '/find/', label: 'Find software' };
