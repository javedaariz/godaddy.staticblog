// Scoring and ranking weights, published on /editorial-policy/scoring/.
// Weights are percentages and must add up to 100 (tests/scoring.test.ts checks this).
// Commercial relationships are never an input to any of these.

export interface Criterion { key: string; label: string; weight: number; what: string }

/** Default review scoring, used unless a category defines its own methodology. */
export const reviewCriteria: Criterion[] = [
  { key: 'features', label: 'Features and functionality', weight: 25, what: 'Does it do the jobs this audience needs, on the plan they would buy?' },
  { key: 'value', label: 'Value for money', weight: 25, what: 'First-year and ongoing cost for the stated team size, against what you get.' },
  { key: 'ease', label: 'Ease of use', weight: 15, what: 'How long the core tasks take a new user, measured in our trial where we have run one.' },
  { key: 'security', label: 'Security and privacy', weight: 15, what: 'Published security controls, data location, data processing terms and export options.' },
  { key: 'integrations', label: 'Integrations', weight: 10, what: 'Native connections to the tools this audience already uses, and API availability.' },
  { key: 'support', label: 'Customer support', weight: 10, what: 'Support channels and hours on the plan reviewed, and what happened when we used them.' },
];

/** Review categories. Each uses its own methodology below, or the default. */
export const reviewCategories = ['accounting', 'invoicing', 'booking', 'ai-tools', 'automation', 'developer-tools', 'other'] as const;
export type ReviewCategory = (typeof reviewCategories)[number];

export const categoryLabels: Record<ReviewCategory, string> = {
  accounting: 'Accounting software',
  invoicing: 'Invoicing software',
  booking: 'Booking software',
  'ai-tools': 'AI tools',
  automation: 'Automation platforms',
  'developer-tools': 'Developer tools',
  other: 'Other business software',
};

/** Category-specific methodologies override the default. */
export const categoryCriteria: Partial<Record<ReviewCategory, Criterion[]>> = {
  accounting: [
    { key: 'features', label: 'Bookkeeping and compliance', weight: 30, what: 'Invoicing, bank feeds, receipts, VAT returns and Making Tax Digital for Income Tax on the plan reviewed.' },
    { key: 'value', label: 'Value for money', weight: 25, what: 'First-year and ongoing cost for the stated business, including VAT and add-ons.' },
    { key: 'ease', label: 'Ease of use', weight: 15, what: 'Time and steps for the core tasks in our trial script.' },
    { key: 'security', label: 'Security and privacy', weight: 15, what: 'Two-factor sign-in, data location, data processing terms and full data export.' },
    { key: 'integrations', label: 'Integrations', weight: 10, what: 'UK bank feeds, payments, payroll and accountant access.' },
    { key: 'support', label: 'Customer support', weight: 5, what: 'UK support hours and channels on the plan reviewed.' },
  ],
  'ai-tools': [
    { key: 'quality', label: 'Output quality', weight: 25, what: 'Accuracy and usefulness on our fixed set of business tasks, checked by a person.' },
    { key: 'privacy', label: 'Privacy and data use', weight: 25, what: 'Whether inputs train models, retention, data location, business terms and admin controls.' },
    { key: 'value', label: 'Value for money', weight: 20, what: 'Cost per user for the plan a small team would need, and usage limits.' },
    { key: 'ease', label: 'Ease of use', weight: 10, what: 'How quickly a non-specialist gets a usable result.' },
    { key: 'integrations', label: 'Integrations', weight: 10, what: 'Connections to email, documents and chat tools, and API availability.' },
    { key: 'support', label: 'Support and reliability', weight: 10, what: 'Status history, support channels and documentation.' },
  ],
  automation: [
    { key: 'capability', label: 'Workflow capability', weight: 25, what: 'Triggers, conditions, loops, error handling and data transformation.' },
    { key: 'value', label: 'Value for money', weight: 20, what: 'Cost at realistic task or run volumes, including overage.' },
    { key: 'reliability', label: 'Reliability and monitoring', weight: 15, what: 'Retries, logs, alerting and run history.' },
    { key: 'security', label: 'Security and privacy', weight: 15, what: 'Credential storage, data location, access control and audit logs.' },
    { key: 'integrations', label: 'Integrations', weight: 15, what: 'Coverage of common UK business apps and generic HTTP/webhook support.' },
    { key: 'ease', label: 'Ease of use', weight: 10, what: 'Time to build our reference workflows.' },
  ],
  'developer-tools': [
    { key: 'capability', label: 'Capability', weight: 25, what: 'How well it does the core job on our reference project.' },
    { key: 'dx', label: 'Developer experience', weight: 20, what: 'Setup time, documentation, error messages and local workflow.' },
    { key: 'value', label: 'Value for money', weight: 15, what: 'Cost at small-team scale and the free tier limits.' },
    { key: 'security', label: 'Security', weight: 15, what: 'Access control, secrets handling, audit and compliance documentation.' },
    { key: 'ecosystem', label: 'Ecosystem and integrations', weight: 15, what: 'CI/CD, IDE and cloud integrations; lock-in and export.' },
    { key: 'support', label: 'Docs and support', weight: 10, what: 'Quality of docs, community and paid support.' },
  ],
};

/** The methodology a review in this category is scored against. */
export const criteriaFor = (category: string): Criterion[] => categoryCriteria[category as ReviewCategory] ?? reviewCriteria;

/** Software Finder ranking weights for plans that pass every mandatory requirement. */
export const finderWeights: Criterion[] = [
  { key: 'features', label: 'Feature suitability', weight: 35, what: 'How many of your optional features the plan confirms.' },
  { key: 'budget', label: 'Budget suitability', weight: 25, what: 'How far the regular monthly cost sits within your budget.' },
  { key: 'team', label: 'Team-size suitability', weight: 15, what: 'Whether your team fits the included users without costly extras.' },
  { key: 'security', label: 'Security and privacy suitability', weight: 15, what: 'How many of your security requirements are confirmed.' },
  { key: 'integrations', label: 'Integration suitability', weight: 10, what: 'How many of your required integrations are confirmed.' },
];

export const total = (c: Criterion[]) => c.reduce((s, x) => s + x.weight, 0);
