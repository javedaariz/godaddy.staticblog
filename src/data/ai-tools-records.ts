// AI tool records. Read the rules at the top of ai-tools.ts before editing.
// Every fact below was read from the cited official page on the `checked` date.
// Prices are in the smallest currency unit (USD cents, EUR cents) exactly as published; we do
// not convert currencies. Unknowns are null.

import type { AiTool, Source } from './ai-tools.ts';

const D = '2026-12-15';
const src = (title: string, url: string, checked = D): Source => ({ title, url, checked });
const noPrivacy = { trainsOnInputsByDefault: null, trainingOptOut: null, dpa: null, notes: null, policyUrl: null };

const claudePricing = src('Claude pricing', 'https://claude.com/pricing');
const copilotPlans = src('GitHub Copilot plans', 'https://github.com/features/copilot/plans');
const n8nPricing = src('n8n pricing', 'https://n8n.io/pricing/');
const zapierPricing = src('Zapier pricing', 'https://zapier.com/pricing');
const ollamaRepo = src('Ollama on GitHub', 'https://github.com/ollama/ollama');
const chatgptPricing = src('ChatGPT pricing', 'https://chatgpt.com/pricing');
const makePricing = src('Make pricing', 'https://www.make.com/en/pricing');
const perplexityPro = src('Perplexity Pro', 'https://www.perplexity.ai/pro');

export const aiTools: AiTool[] = [
  {
    slug: 'claude', name: 'Claude', provider: 'Anthropic', website: 'https://claude.com/',
    category: 'chatbots', alsoIn: ['coding', 'research'],
    description: 'General AI assistant from Anthropic with free, individual and per-seat team plans, plus a separately billed API.',
    features: [
      'Free plan available',
      'Individual paid plans: Pro, Max and Ultra',
      'Team plan for 2 to 150 users with Standard and Premium seats',
      'API billed separately per million tokens',
      'Max, Ultra and Team plans include an allowance of API credits',
    ],
    plans: [
      { name: 'Free', price: 0, currency: 'USD', billing: 'month', perUser: false, includesTax: false, source: claudePricing },
      { name: 'Pro (monthly billing)', price: 2000, currency: 'USD', billing: 'month', perUser: false, includesTax: false, source: claudePricing },
      { name: 'Pro (annual billing)', price: 20000, currency: 'USD', billing: 'year', perUser: false, includesTax: false, note: 'Shown as $17/month billed up front', source: claudePricing },
      { name: 'Max', price: 10000, currency: 'USD', billing: 'month', perUser: false, includesTax: false, note: 'Includes $100/month of API credits', source: claudePricing },
      { name: 'Ultra', price: 20000, currency: 'USD', billing: 'month', perUser: false, includesTax: false, note: 'Includes $200/month of API credits', source: claudePricing },
      { name: 'Team Standard seat (monthly billing)', price: 2500, currency: 'USD', billing: 'month', perUser: true, includesTax: false, note: '2 to 150 users', source: claudePricing },
      { name: 'Team Standard seat (annual billing)', price: 2000, currency: 'USD', billing: 'month', perUser: true, includesTax: false, note: 'Per seat per month, billed annually', source: claudePricing },
    ],
    freePlan: true, freeTrial: null,
    platforms: ['web', 'api'], api: true, integrations: [],
    audiences: ['business', 'developers', 'individuals', 'content-creators'],
    deployment: ['cloud'], openSource: false,
    advantages: ['A free plan lets you try it before paying', 'Team plan supports per-seat Standard and Premium seats in one workspace'],
    limitations: ['Published prices are in US dollars and exclude applicable tax', 'API use is billed separately from chat subscriptions, except the credits included in some plans'],
    privacy: noPrivacy, commercialUse: null,
    sources: [claudePricing], lastVerified: D, assessment: 'research',
    alternatives: ['chatgpt', 'perplexity'], editorial: 'published',
  },
  {
    slug: 'github-copilot', name: 'GitHub Copilot', provider: 'GitHub (Microsoft)', website: 'https://github.com/features/copilot',
    category: 'coding', alsoIn: ['agents'],
    description: 'AI coding assistant from GitHub with a free tier of 2,000 completions a month and per-user paid plans.',
    features: ['Free plan with 2,000 completions per month and entry-level models', 'Paid individual plans: Pro, Pro+ and Max', 'Business and Enterprise plans through sales'],
    plans: [
      { name: 'Free', price: 0, currency: 'USD', billing: 'month', perUser: true, includesTax: null, note: '2,000 completions/month, entry-level models', source: copilotPlans },
      { name: 'Pro', price: 1000, currency: 'USD', billing: 'month', perUser: true, includesTax: null, source: copilotPlans },
      { name: 'Pro+', price: 3900, currency: 'USD', billing: 'month', perUser: true, includesTax: null, source: copilotPlans },
      { name: 'Max', price: 10000, currency: 'USD', billing: 'month', perUser: true, includesTax: null, source: copilotPlans },
    ],
    freePlan: true, freeTrial: null,
    platforms: [], api: null, integrations: [],
    audiences: ['developers'], deployment: ['cloud'], openSource: false,
    advantages: ['Free tier needs no credit card, according to the plans page'],
    limitations: ['Free tier is limited to 2,000 completions and entry-level models per month', 'Business and Enterprise prices are not published on the plans page'],
    privacy: noPrivacy, commercialUse: null,
    sources: [copilotPlans], lastVerified: D, assessment: 'research',
    alternatives: ['claude'], editorial: 'published',
  },
  {
    slug: 'n8n', name: 'n8n', provider: 'n8n', website: 'https://n8n.io/',
    category: 'automation', alsoIn: ['agents'],
    description: 'Workflow automation platform priced by workflow executions, available hosted by n8n or self-hosted.',
    features: ['Plans priced by workflow executions with unlimited steps', 'Hosted plans (Starter, Pro) and a self-hosted Business plan', 'A self-hosted community version is published on GitHub'],
    plans: [
      { name: 'Starter (hosted)', price: 2000, currency: 'EUR', billing: 'month', perUser: false, includesTax: null, note: 'Billed annually; 2,500 workflow executions/month', source: n8nPricing },
      { name: 'Pro (hosted)', price: 5000, currency: 'EUR', billing: 'month', perUser: false, includesTax: null, note: 'Billed annually; 10,000 workflow executions/month', source: n8nPricing },
      { name: 'Business (self-hosted)', price: 66700, currency: 'EUR', billing: 'month', perUser: false, includesTax: null, note: 'Billed annually; 40,000 workflow executions', source: n8nPricing },
    ],
    freePlan: null, freeTrial: null,
    platforms: ['web'], api: null, integrations: [],
    audiences: ['business', 'developers'], deployment: ['cloud', 'self-hosted'], openSource: null,
    advantages: ['Can be self-hosted, so workflow data can stay on your own servers', 'Pricing counts whole workflow executions rather than individual steps'],
    limitations: ['Listed prices are for annual billing; monthly prices are not shown on the pricing page', 'Self-hosting means you run, update and secure the server yourself'],
    privacy: noPrivacy, commercialUse: null,
    sources: [n8nPricing], lastVerified: D, assessment: 'research',
    alternatives: ['zapier', 'make'], editorial: 'published',
  },
  {
    slug: 'zapier', name: 'Zapier', provider: 'Zapier', website: 'https://zapier.com/',
    category: 'automation', alsoIn: ['agents'],
    description: 'App automation platform priced by monthly tasks, with a free plan of 100 tasks a month.',
    features: ['Free plan with 100 tasks per month', 'Paid plans scale with the number of tasks you choose', 'Prices can be shown in GBP, EUR and other currencies'],
    plans: [
      { name: 'Free', price: 0, currency: 'USD', billing: 'month', perUser: false, includesTax: null, note: '100 tasks/month', source: zapierPricing },
      { name: 'Professional (from)', price: 1999, currency: 'USD', billing: 'month', perUser: false, includesTax: null, note: 'Starting price for 750 tasks; annual billing is discounted', source: zapierPricing },
      { name: 'Team (from)', price: 6900, currency: 'USD', billing: 'month', perUser: false, includesTax: null, note: 'Starting price for 2,000 tasks', source: zapierPricing },
    ],
    freePlan: true, freeTrial: null,
    platforms: ['web'], api: null, integrations: [],
    audiences: ['business', 'individuals'], deployment: ['cloud'], openSource: false,
    advantages: ['Free plan for testing simple automations'],
    limitations: ['Cost rises with task volume; listed prices are starting prices', 'Enterprise pricing is by quotation'],
    privacy: noPrivacy, commercialUse: null,
    sources: [zapierPricing], lastVerified: D, assessment: 'research',
    alternatives: ['n8n', 'make'], editorial: 'published',
  },
  {
    slug: 'ollama', name: 'Ollama', provider: 'Ollama', website: 'https://ollama.com/',
    category: 'local-open-source', alsoIn: ['coding'],
    description: 'Runs open AI models on your own computer on macOS, Windows or Linux, with a local REST API for apps.',
    features: ['Runs open models locally on macOS, Windows and Linux', 'Official Docker image', 'Local REST API (http://localhost:11434) for running and managing models', 'MIT-licensed source code on GitHub'],
    plans: [],
    freePlan: null, freeTrial: null,
    platforms: ['macos', 'windows', 'linux', 'cli', 'api'], api: true, integrations: [],
    audiences: ['developers', 'business', 'individuals'], deployment: ['local', 'self-hosted'], openSource: true,
    advantages: ['Prompts and files can stay on your own machine when you run models locally', 'Apps can call it through a local REST API'],
    limitations: ['Speed and the size of model you can run depend on your CPU, GPU and memory', 'Cloud plan prices are not shown on the home page; check the pricing page before relying on hosted use'],
    privacy: { trainsOnInputsByDefault: null, trainingOptOut: null, dpa: null, notes: 'Local use runs on your own hardware. Cloud features, if used, have their own terms.', policyUrl: null },
    commercialUse: 'The Ollama software is MIT-licensed. Each model has its own licence, which decides commercial use.',
    sources: [src('Ollama home page', 'https://ollama.com/'), ollamaRepo], lastVerified: D, assessment: 'research',
    alternatives: [], editorial: 'published',
  },
  // ---- Researching: not built until the gaps are filled from official pages ----
  {
    slug: 'chatgpt', name: 'ChatGPT', provider: 'OpenAI', website: 'https://chatgpt.com/',
    category: 'chatbots', alsoIn: ['research'],
    description: 'General AI assistant from OpenAI with Free, Go, Plus, Pro, Business and Enterprise plans priced per user.',
    features: ['Paid plans are priced per user per month', 'Business workspaces support 1 to 200 seats', 'Go plan may include ads'],
    plans: [], freePlan: true, freeTrial: null,
    platforms: ['web'], api: null, integrations: [],
    audiences: ['business', 'individuals', 'students', 'content-creators'], deployment: ['cloud'], openSource: false,
    advantages: [], limitations: ['Prices were not readable on the pricing page when checked'],
    privacy: noPrivacy, commercialUse: null,
    sources: [chatgptPricing], lastVerified: null, assessment: 'research',
    alternatives: ['claude', 'perplexity'], editorial: 'research',
  },
  {
    slug: 'make', name: 'Make', provider: 'Make', website: 'https://www.make.com/',
    category: 'automation', alsoIn: [],
    description: 'Visual automation platform with a free plan of 1,000 credits a month and paid Core, Pro and Teams plans.',
    features: ['Free plan with 1,000 credits per month'],
    plans: [], freePlan: true, freeTrial: null,
    platforms: ['web'], api: null, integrations: [],
    audiences: ['business'], deployment: ['cloud'], openSource: false,
    advantages: [], limitations: ['Paid plan prices were not readable on the pricing page when checked'],
    privacy: noPrivacy, commercialUse: null,
    sources: [makePricing], lastVerified: null, assessment: 'research',
    alternatives: ['n8n', 'zapier'], editorial: 'research',
  },
  {
    slug: 'perplexity', name: 'Perplexity', provider: 'Perplexity AI', website: 'https://www.perplexity.ai/',
    category: 'research', alsoIn: ['chatbots'],
    description: 'AI search and research assistant that answers questions with sources, with free and paid plans.',
    features: ['Pro plan adds deep research, more file uploads and newer models'],
    plans: [], freePlan: null, freeTrial: null,
    platforms: ['web'], api: null, integrations: [],
    audiences: ['individuals', 'students', 'business'], deployment: ['cloud'], openSource: false,
    advantages: [], limitations: ['Prices were not published on the Pro page when checked'],
    privacy: noPrivacy, commercialUse: null,
    sources: [perplexityPro], lastVerified: null, assessment: 'research',
    alternatives: ['claude', 'chatgpt'], editorial: 'research',
  },
];
