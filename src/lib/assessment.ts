// Scored self-assessments (AI readiness, software modernisation). Pure functions, tested in
// tests/assessment.test.ts. Each question has 4 answers scored 0-3. A dimension's score is the
// share of available points, 0-100. The overall score is the average of the dimensions, so a
// dimension with more questions does not count for more. The weakest dimensions get the advice.
// Answers stay in the browser.

export interface Option { label: string; points: 0 | 1 | 2 | 3 }
export interface Question { id: string; dimension: string; text: string; help?: string; options: [Option, Option, Option, Option] }
export interface Dimension { id: string; name: string; advice: string }
export interface Band { min: number; title: string; summary: string }

export interface Assessment {
  id: string;
  /** 'ready': a higher score is better. 'risk': a higher score means more urgent problems. */
  direction: 'ready' | 'risk';
  dimensions: Dimension[];
  questions: Question[];
  /** Highest `min` first. */
  bands: Band[];
}

export type Answers = Record<string, number | undefined>;

export interface DimensionScore { dimension: Dimension; score: number; answered: number; total: number }

export interface AssessmentResult {
  complete: boolean;
  answered: number;
  total: number;
  /** 0-100, average of dimension scores. null until every question is answered. */
  overall: number | null;
  band: Band | null;
  dimensions: DimensionScore[];
  /** Up to two dimensions most in need of attention: below 67 for 'ready' (lowest first), 34 or more for 'risk' (highest first). */
  priorities: DimensionScore[];
}

export function scoreAssessment(a: Assessment, answers: Answers): AssessmentResult {
  const valid = (q: Question) => {
    const v = answers[q.id];
    return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 3 ? v : undefined;
  };
  const dims: DimensionScore[] = a.dimensions.map((d) => {
    const qs = a.questions.filter((q) => q.dimension === d.id);
    const got = qs.map(valid).filter((v): v is number => v !== undefined);
    const score = qs.length ? Math.round((got.reduce((s, v) => s + v, 0) / (qs.length * 3)) * 100) : 0;
    return { dimension: d, score, answered: got.length, total: qs.length };
  });
  const answered = dims.reduce((s, d) => s + d.answered, 0);
  const total = a.questions.length;
  const complete = answered === total;
  const overall = complete ? Math.round(dims.reduce((s, d) => s + d.score, 0) / dims.length) : null;
  const band = overall === null ? null : a.bands.find((b) => overall >= b.min) ?? a.bands[a.bands.length - 1];
  const needs = (d: DimensionScore) => (a.direction === 'ready' ? d.score < 67 : d.score >= 34);
  const worstFirst = (x: DimensionScore, y: DimensionScore) => (a.direction === 'ready' ? x.score - y.score : y.score - x.score);
  const priorities = complete ? dims.filter(needs).sort(worstFirst).slice(0, 2) : [];
  return { complete, answered, total, overall, band, dimensions: dims, priorities };
}

/** Checks a question set is well formed. Used by the tests. */
export function checkAssessment(a: Assessment): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const dimIds = new Set(a.dimensions.map((d) => d.id));
  for (const q of a.questions) {
    if (ids.has(q.id)) problems.push(`duplicate question ${q.id}`);
    ids.add(q.id);
    if (!dimIds.has(q.dimension)) problems.push(`${q.id}: unknown dimension ${q.dimension}`);
    const pts = q.options.map((o) => o.points).sort();
    if (pts.join() !== '0,1,2,3') problems.push(`${q.id}: options must score 0, 1, 2 and 3 once each`);
  }
  for (const d of a.dimensions) if (!a.questions.some((q) => q.dimension === d.id)) problems.push(`dimension ${d.id} has no questions`);
  for (let i = 1; i < a.bands.length; i++) if (a.bands[i].min >= a.bands[i - 1].min) problems.push('bands must be in descending order of min');
  if (a.bands.at(-1)?.min !== 0) problems.push('lowest band must start at 0');
  return problems;
}

// ---------------------------------------------------------------------------------------------
// AI business readiness. Higher = more ready.

export const aiReadiness: Assessment = {
  id: 'ai-readiness',
  direction: 'ready',
  dimensions: [
    { id: 'goals', name: 'Clear use cases', advice: 'Pick one task that is frequent, text-heavy and easy to check, and write down what "better" means (time, errors, response speed) before choosing a tool.' },
    { id: 'data', name: 'Data and documents', advice: 'Get the information the AI would need into one place, in a consistent format, with someone responsible for keeping it current. AI cannot fix scattered or out-of-date records.' },
    { id: 'process', name: 'Documented processes', advice: 'Write the process down as steps, including the exceptions, before automating it. If two people do it differently, agree one way first.' },
    { id: 'people', name: 'People and skills', advice: 'Name one owner, give them a few hours a week, and let staff try approved tools on low-risk work so they learn where AI helps and where it fails.' },
    { id: 'risk', name: 'Governance and risk', advice: 'Write a one-page AI use policy: which tools are approved, what data must never be pasted in, and which outputs a person must check before they are used.' },
    { id: 'tech', name: 'Systems and budget', advice: 'Check which of your current systems have APIs or built-in AI features, and set a small, capped monthly budget for a pilot so costs cannot run away.' },
  ],
  questions: [
    { id: 'g1', dimension: 'goals', text: 'Have you identified specific tasks you would like AI to help with?', options: [{ label: 'No, not yet', points: 0 }, { label: 'Some general ideas', points: 1 }, { label: 'A short list of tasks', points: 2 }, { label: 'Yes, with the time each one takes today', points: 3 }] },
    { id: 'g2', dimension: 'goals', text: 'How would you know whether an AI project worked?', options: [{ label: 'We have not thought about it', points: 0 }, { label: 'It would feel faster or easier', points: 1 }, { label: 'We would compare time or errors informally', points: 2 }, { label: 'We have a baseline figure to measure against', points: 3 }] },
    { id: 'd1', dimension: 'data', text: 'Where does the information for those tasks live?', options: [{ label: 'Mostly in people\'s heads or inboxes', points: 0 }, { label: 'Spread across many files and tools', points: 1 }, { label: 'Mostly in a few shared systems', points: 2 }, { label: 'In one system of record we trust', points: 3 }] },
    { id: 'd2', dimension: 'data', text: 'How accurate and up to date is that information?', options: [{ label: 'We often find mistakes or old versions', points: 0 }, { label: 'Patchy: it depends who updated it', points: 1 }, { label: 'Generally reliable', points: 2 }, { label: 'Reliable, with an owner who keeps it current', points: 3 }] },
    { id: 'd3', dimension: 'data', text: 'Do you know which of your data is personal or confidential?', help: 'For example customer details, staff records, contracts or financial data.', options: [{ label: 'No', points: 0 }, { label: 'Roughly', points: 1 }, { label: 'Yes, for the main systems', points: 2 }, { label: 'Yes, and it is labelled or separated', points: 3 }] },
    { id: 'p1', dimension: 'process', text: 'Are the tasks you would automate written down step by step?', options: [{ label: 'No, people just know how', points: 0 }, { label: 'Partly, in old notes', points: 1 }, { label: 'Yes, for the main path', points: 2 }, { label: 'Yes, including exceptions and who approves what', points: 3 }] },
    { id: 'p2', dimension: 'process', text: 'Does everyone do these tasks the same way?', options: [{ label: 'Everyone has their own way', points: 0 }, { label: 'Similar, with frequent differences', points: 1 }, { label: 'Mostly the same', points: 2 }, { label: 'Yes, it is a standard process', points: 3 }] },
    { id: 'h1', dimension: 'people', text: 'Who would own an AI project day to day?', options: [{ label: 'Nobody has time', points: 0 }, { label: 'Whoever is interested, around other work', points: 1 }, { label: 'A named person, a few hours a month', points: 2 }, { label: 'A named person with time set aside each week', points: 3 }] },
    { id: 'h2', dimension: 'people', text: 'How comfortable is your team using AI tools?', options: [{ label: 'Mostly not used, or some resistance', points: 0 }, { label: 'A few people experiment privately', points: 1 }, { label: 'Several use approved tools regularly', points: 2 }, { label: 'Most use them and share what works', points: 3 }] },
    { id: 'r1', dimension: 'risk', text: 'Do you have rules on what staff may put into AI tools?', options: [{ label: 'No', points: 0 }, { label: 'Informal guidance only', points: 1 }, { label: 'A written policy', points: 2 }, { label: 'A written policy, with approved tools and training', points: 3 }] },
    { id: 'r2', dimension: 'risk', text: 'When AI produces something that goes to a customer, who checks it?', options: [{ label: 'It would go out as is', points: 0 }, { label: 'Sometimes checked', points: 1 }, { label: 'Usually checked by a person', points: 2 }, { label: 'Always checked, with clear rules on what needs review', points: 3 }] },
    { id: 't1', dimension: 'tech', text: 'Can your main business systems connect to other tools?', help: 'For example through an API, Zapier or Make, or built-in integrations.', options: [{ label: 'Not that we know of', points: 0 }, { label: 'Some can, we have not tried', points: 1 }, { label: 'Yes, we already use some integrations', points: 2 }, { label: 'Yes, and we know which have APIs', points: 3 }] },
    { id: 't2', dimension: 'tech', text: 'Is there budget for a small pilot?', options: [{ label: 'No budget', points: 0 }, { label: 'Possibly, if someone makes the case', points: 1 }, { label: 'Yes, a small amount', points: 2 }, { label: 'Yes, with a monthly cap agreed', points: 3 }] },
  ],
  bands: [
    { min: 70, title: 'Ready to scale', summary: 'You have the foundations. Run pilots with clear success measures and plan how to support them once they are live.' },
    { min: 45, title: 'Ready for a focused pilot', summary: 'Start with one well-defined task, measure it against today, and fix the weaker areas below as you go.' },
    { min: 0, title: 'Build the foundations first', summary: 'Buying AI tools now is likely to disappoint. A few weeks on the basics below will make any later project cheaper and more likely to work.' },
  ],
};

// ---------------------------------------------------------------------------------------------
// Software modernisation. Higher = more urgent need to modernise.

export const modernisation: Assessment = {
  id: 'modernisation',
  direction: 'risk',
  dimensions: [
    { id: 'support', name: 'Support and security', advice: 'List every framework, runtime, database and operating system the application depends on, with its end-of-support date. Anything already out of support is the first thing to plan around.' },
    { id: 'change', name: 'Speed and cost of change', advice: 'Measure how long a small change takes from request to release. Automated tests and a repeatable deployment usually help more than a rewrite.' },
    { id: 'skills', name: 'Skills and knowledge', advice: 'Get the knowledge out of people\'s heads: a short architecture note, how to build and deploy it, and the known problem areas. Then reduce reliance on any single person.' },
    { id: 'fit', name: 'Business fit', advice: 'Write down what the business now needs that the system cannot do (integrations, mobile, reporting). That list decides whether to extend, replace or rebuild.' },
    { id: 'ops', name: 'Running costs and reliability', advice: 'Track outages and hosting or licence costs for three months. A move to managed hosting is often cheaper and lower risk than changing the code.' },
  ],
  questions: [
    { id: 's1', dimension: 'support', text: 'Is the framework or language version still supported by its vendor?', help: 'For example .NET Framework vs current .NET, an old PHP or Java version, or an unsupported database.', options: [{ label: 'Yes, current version', points: 0 }, { label: 'Supported, but nearing end of support', points: 1 }, { label: 'Out of support', points: 3 }, { label: 'We do not know', points: 2 }] },
    { id: 's2', dimension: 'support', text: 'How quickly can you apply security updates?', options: [{ label: 'Routinely, within days', points: 0 }, { label: 'Within a few weeks', points: 1 }, { label: 'Only with significant effort or risk', points: 2 }, { label: 'We cannot update parts of it any more', points: 3 }] },
    { id: 'c1', dimension: 'change', text: 'How long does a small change take to reach users?', options: [{ label: 'Days', points: 0 }, { label: '1 to 4 weeks', points: 1 }, { label: '1 to 3 months', points: 2 }, { label: 'Longer, or changes are avoided', points: 3 }] },
    { id: 'c2', dimension: 'change', text: 'How often do changes break something else?', options: [{ label: 'Rarely: automated tests catch problems', points: 0 }, { label: 'Occasionally', points: 1 }, { label: 'Often', points: 2 }, { label: 'Almost every release', points: 3 }] },
    { id: 'k1', dimension: 'skills', text: 'How many people understand how the system works?', options: [{ label: 'A team, and it is documented', points: 0 }, { label: 'Several people', points: 1 }, { label: 'One or two people', points: 2 }, { label: 'Nobody still here fully understands it', points: 3 }] },
    { id: 'k2', dimension: 'skills', text: 'How easy is it to hire or contract people with the right skills?', options: [{ label: 'Easy: mainstream technology', points: 0 }, { label: 'Possible, with some effort', points: 1 }, { label: 'Hard and expensive', points: 2 }, { label: 'Very hard: the skills are rare', points: 3 }] },
    { id: 'f1', dimension: 'fit', text: 'Does the system still do what the business needs?', options: [{ label: 'Yes', points: 0 }, { label: 'Mostly, with some workarounds', points: 1 }, { label: 'Many workarounds and spreadsheets around it', points: 2 }, { label: 'It is holding the business back', points: 3 }] },
    { id: 'f2', dimension: 'fit', text: 'Can it connect to the other tools you use or want to use?', options: [{ label: 'Yes, through APIs', points: 0 }, { label: 'Some integrations, with effort', points: 1 }, { label: 'Only by file exports or manual copying', points: 2 }, { label: 'No', points: 3 }] },
    { id: 'o1', dimension: 'ops', text: 'How reliable is it?', options: [{ label: 'Rarely any problems', points: 0 }, { label: 'Occasional problems', points: 1 }, { label: 'Regular outages or slowdowns', points: 2 }, { label: 'Frequent issues that affect customers', points: 3 }] },
    { id: 'o2', dimension: 'ops', text: 'Where and how is it hosted?', options: [{ label: 'Managed cloud or platform service', points: 0 }, { label: 'Cloud virtual machines we maintain', points: 1 }, { label: 'Our own servers, maintained', points: 2 }, { label: 'Old hardware, or a server nobody wants to touch', points: 3 }] },
  ],
  bands: [
    { min: 67, title: 'High priority: plan modernisation now', summary: 'Several risks are already affecting security or the business. Start with an assessment of options (upgrade in place, re-platform, replace or rebuild) and a plan for the out-of-support parts.' },
    { min: 34, title: 'Medium priority: plan within a year', summary: 'The system works but is getting harder and riskier to change. Fix the weakest areas below and set a date to review the options.' },
    { min: 0, title: 'Low priority: keep it healthy', summary: 'No urgent need to modernise. Keep dependencies up to date and review again once a year.' },
  ],
};
