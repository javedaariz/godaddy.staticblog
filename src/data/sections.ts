// Phase 1 section hubs that are not driven by the existing niche or guide categories.
// Each hub has real introductory guidance, lists any published content that belongs to it,
// and stays `noindex` (and out of the sitemap) until at least one published item exists.
// `planned` topics come from the editorial backlog and are shown as "being researched",
// never as published articles.

import type { CategoryKey } from './site';

export type SectionKey = 'ai-tools' | 'automation' | 'developers';

export interface Section {
  title: string;
  /** H1 on the hub page. */
  heading: string;
  description: string;
  lead: string;
  /** Guide categories whose published posts are listed on this hub. */
  categories: CategoryKey[];
  /** Post ids (from src/content/posts) that belong here even if their category is elsewhere. */
  posts?: string[];
  /** Practical checklist shown on the hub. Evergreen, no prices or claims about named products. */
  checklist: { title: string; items: string[] };
  /** Related tools and pages on this site. */
  related: { href: string; label: string; note: string }[];
  planned: string[];
  /** Matching consulting service, if any (slug in src/content/services). */
  service?: string;
  icon: string;
}

export const sections: Record<SectionKey, Section> = {
  'ai-tools': {
    title: 'AI Tools',
    heading: 'AI tools for UK small businesses and professionals',
    description:
      'Practical guidance on choosing AI tools for a UK small business or technical team: data handling, cost control and where AI genuinely saves time.',
    lead: 'AI assistants, coding tools and agents change quickly. Our focus is the decisions that stay the same: what the tool does with your data, what it really costs per month, and whether it saves more time than it takes to check its work.',
    categories: ['tech-ai'],
    checklist: {
      title: 'Before you pay for an AI tool',
      items: [
        'Read where your prompts and files are stored, for how long, and whether they are used to train models. Business plans often differ from free plans.',
        'Check whether data is processed in the UK or EU, and whether the provider offers a data processing agreement.',
        'Work out the monthly cost per person, including any usage-based charges, not just the headline seat price.',
        'Decide who checks the output. AI drafts still need a human to verify facts, figures and code.',
        'Prefer tools that let you export your data and cancel monthly while you test them.',
      ],
    },
    related: [
      { href: '/tools/ai-automation-roi-calculator/', label: 'AI and automation ROI calculator', note: 'Check whether an AI tool pays for itself in cash, not just time.' },
      { href: '/tools/software-cost-calculator/', label: '12-month software cost calculator', note: 'Compare subscription costs, including annual billing and extra users.' },
      { href: '/find/?niche=software', label: 'Software Finder', note: 'Find software plans within a monthly budget.' },
    ],
    planned: [
      'Best AI tools for UK small businesses',
      'Best AI tools for software developers',
      'Claude Code vs GitHub Copilot',
      'How to run AI locally without sharing your data',
      'Private AI solutions for small businesses',
    ],
    service: 'private-ai-assessment',
    icon: 'M12 3l1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8zM18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z',
  },
  automation: {
    title: 'Automation',
    heading: 'Business automation for small UK businesses',
    description:
      'How to automate invoices, bookings, leads and admin in a small UK business: what to automate first, what it costs and how to keep it reliable.',
    lead: 'Most small businesses lose hours each week copying data between email, spreadsheets, accounting and booking tools. Automation can remove much of that, but only if the process is clear first and someone owns it when it breaks.',
    categories: [],
    checklist: {
      title: 'How to pick your first automation',
      items: [
        'List the tasks you repeat every week and roughly how long each takes. Start with the most frequent, not the most complex.',
        'Write the process down step by step before choosing a tool. If you cannot describe it, you cannot automate it.',
        'Check which of your existing tools already have the integration built in before adding a separate automation platform.',
        'Price the automation platform on the number of tasks or runs you will actually use each month, and allow for growth.',
        'Separate time saved from cash saved. Time saved is only worth money if you use it for paid work or it replaces a cost.',
        'Decide how you will notice a failure: an alert, a daily summary or a weekly check.',
      ],
    },
    related: [
      { href: '/tools/ai-automation-roi-calculator/', label: 'AI and automation ROI calculator', note: 'Hours freed, cash savings and payback for one automation.' },
      { href: '/tools/software-cost-calculator/', label: '12-month software cost calculator', note: 'Work out the yearly cost of the tools in your stack.' },
      { href: '/software/', label: 'Business software', note: 'Accounting, invoicing and booking software compared.' },
    ],
    planned: [
      'Make vs n8n vs Zapier',
      'How to automate a small business for under £100 a month',
      'How to automate invoice processing',
      'Business automation costs in the UK',
    ],
    service: 'automation-assessment',
    icon: 'M4 7h10m0 0l-3-3m3 3l-3 3M20 17H10m0 0l3-3m-3 3l3 3',
  },
  developers: {
    title: 'Developer Hub',
    heading: 'Developer Hub: architecture, migration and tooling',
    description:
      'Guides for developers and technical architects: .NET migration, cloud hosting choices, AI coding tools and software architecture, from practical experience.',
    lead: 'Guides for developers, contractors and technical architects who have to make and defend technology decisions: migrating legacy .NET, choosing cloud hosting, and adopting AI coding tools without losing control of quality or cost.',
    categories: [],
    checklist: {
      title: 'Questions to answer before a migration',
      items: [
        'What does the application do today, who depends on it and what breaks if it is down for an hour?',
        'Which framework versions, libraries and third-party components are out of support, and when?',
        'Is there an automated test suite you trust enough to refactor against? If not, that is the first task.',
        'Can you migrate in slices behind the existing interface instead of a single big-bang rewrite?',
        'What will hosting cost after the move, including environments for testing and staging?',
      ],
    },
    related: [
      { href: '/tools/software-cost-calculator/', label: '12-month software cost calculator', note: 'Cost out SaaS subscriptions for your team.' },
    ],
    planned: [
      '.NET Framework migration guide',
      'Legacy .NET migration costs',
      'Monolith to microservices migration',
      'Cloud hosting for .NET applications',
      'Azure vs AWS for small businesses',
      'Best technology stack for a SaaS product',
      'Best AI coding tools for C# developers',
    ],
    service: 'legacy-migration-assessment',
    icon: 'M8 9l-4 3 4 3m8-6l4 3-4 3m-5-9l-2 12',
  },
};

export const sectionKeys = Object.keys(sections) as SectionKey[];
