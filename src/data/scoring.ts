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

/** Category-specific methodologies override the default. Empty until a category needs one. */
export const categoryCriteria: Record<string, Criterion[]> = {};

/** Software Finder ranking weights for plans that pass every mandatory requirement. */
export const finderWeights: Criterion[] = [
  { key: 'features', label: 'Feature suitability', weight: 35, what: 'How many of your optional features the plan confirms.' },
  { key: 'budget', label: 'Budget suitability', weight: 25, what: 'How far the regular monthly cost sits within your budget.' },
  { key: 'team', label: 'Team-size suitability', weight: 15, what: 'Whether your team fits the included users without costly extras.' },
  { key: 'security', label: 'Security and privacy suitability', weight: 15, what: 'How many of your security requirements are confirmed.' },
  { key: 'integrations', label: 'Integration suitability', weight: 10, what: 'How many of your required integrations are confirmed.' },
];

export const total = (c: Criterion[]) => c.reduce((s, x) => s + x.weight, 0);
