// AI API cost calculator and model comparison. Pure functions, tested in tests/ai-api-cost.test.ts.
//
// Prices are the providers' published standard (pay-as-you-go) text prices in US dollars per
// million tokens, copied from each provider's own pricing page on the date in `verified`.
// They change often: every price is editable on the page, and the page shows the source and date.
// Nothing here is a quote. Money is plain dollars (floats), rounded only for display.

export interface ModelPrice {
  id: string;
  provider: 'Anthropic' | 'OpenAI' | 'Google';
  name: string;
  /** US dollars per 1M input tokens. */
  input: number;
  /** US dollars per 1M output tokens. */
  output: number;
  /** Higher prices that apply when one request's input is longer than `above` tokens. */
  longContext?: { above: number; input: number; output: number };
  source: string;
  verified: string;
  note?: string;
}

const ANTHROPIC = 'https://claude.com/pricing';
const OPENAI = 'https://developers.openai.com/api/docs/pricing';
const GOOGLE = 'https://ai.google.dev/gemini-api/docs/pricing';
export const PRICES_VERIFIED = '2026-12-17';
const VERIFIED = PRICES_VERIFIED;

export const models: ModelPrice[] = [
  { id: 'claude-fable-5-2', provider: 'Anthropic', name: 'Claude Fable 5.2', input: 8, output: 40, source: ANTHROPIC, verified: VERIFIED },
  { id: 'claude-opus-5-5', provider: 'Anthropic', name: 'Claude Opus 5.5', input: 4, output: 20, source: ANTHROPIC, verified: VERIFIED },
  { id: 'claude-sonnet-5-5', provider: 'Anthropic', name: 'Claude Sonnet 5.5', input: 2, output: 10, source: ANTHROPIC, verified: VERIFIED },
  { id: 'claude-haiku-5-5', provider: 'Anthropic', name: 'Claude Haiku 5.5', input: 0.1, output: 0.5, longContext: { above: 100_000, input: 0.5, output: 2.5 }, source: ANTHROPIC, verified: VERIFIED, note: 'Higher price when one request sends more than 100,000 input tokens.' },
  { id: 'gpt-6.3-astra', provider: 'OpenAI', name: 'GPT-6.3 Astra', input: 8, output: 40, source: OPENAI, verified: VERIFIED },
  { id: 'gpt-6.2-sol', provider: 'OpenAI', name: 'GPT-6.2 Sol', input: 2, output: 10, source: OPENAI, verified: VERIFIED },
  { id: 'gpt-6.1-terra', provider: 'OpenAI', name: 'GPT-6.1 Terra', input: 1, output: 5, source: OPENAI, verified: VERIFIED },
  { id: 'gpt-6-luna', provider: 'OpenAI', name: 'GPT-6 Luna', input: 0.1, output: 0.5, source: OPENAI, verified: VERIFIED },
  { id: 'gemini-3.1-pro-preview', provider: 'Google', name: 'Gemini 3.1 Pro (preview)', input: 2, output: 12, longContext: { above: 200_000, input: 4, output: 18 }, source: GOOGLE, verified: VERIFIED, note: 'Preview model. Higher price above 200,000 input tokens per request.' },
  { id: 'gemini-3.5-flash', provider: 'Google', name: 'Gemini 3.5 Flash', input: 1.5, output: 9, source: GOOGLE, verified: VERIFIED },
  { id: 'gemini-3.1-flash-lite', provider: 'Google', name: 'Gemini 3.1 Flash-Lite', input: 0.25, output: 1.5, source: GOOGLE, verified: VERIFIED, note: 'Text, image and video input price. Audio input costs more.' },
];

export const modelById = (id: string) => models.find((m) => m.id === id);

export interface UsageInput {
  /** Requests (calls to the model) per day. */
  requestsPerDay: number;
  /** Days per month the system runs. */
  daysPerMonth: number;
  /** Average input tokens per request: instructions, documents and conversation sent to the model. */
  inputTokens: number;
  /** Average output tokens per request, including any reasoning tokens billed as output. */
  outputTokens: number;
  /** Discount applied to the whole bill, 0-90 (for example batch processing). */
  discountPercent: number;
  /** Safety margin for retries, testing and growth, 0-200. */
  bufferPercent: number;
}

export const usageDefaults: UsageInput = {
  requestsPerDay: 200,
  daysPerMonth: 22,
  inputTokens: 2_000,
  outputTokens: 500,
  discountPercent: 0,
  bufferPercent: 20,
};

type Rule = { min: number; max: number; int?: boolean; label: string };
export const usageRules: Record<keyof UsageInput, Rule> = {
  requestsPerDay: { min: 0, max: 10_000_000, int: true, label: 'Requests per day' },
  daysPerMonth: { min: 1, max: 31, int: true, label: 'Days per month' },
  inputTokens: { min: 0, max: 2_000_000, int: true, label: 'Input tokens per request' },
  outputTokens: { min: 0, max: 200_000, int: true, label: 'Output tokens per request' },
  discountPercent: { min: 0, max: 90, label: 'Discount' },
  bufferPercent: { min: 0, max: 200, label: 'Safety margin' },
};

export function validateUsage(input: Partial<Record<keyof UsageInput, number>>) {
  const errors: Partial<Record<keyof UsageInput, string>> = {};
  const value = { ...usageDefaults };
  for (const k of Object.keys(usageRules) as (keyof UsageInput)[]) {
    const r = usageRules[k];
    const v = input[k];
    if (v === undefined || v === null || Number.isNaN(v)) errors[k] = `Enter ${r.label.toLowerCase()}.`;
    else if (!Number.isFinite(v)) errors[k] = `${r.label} must be a number.`;
    else if (v < r.min) errors[k] = `${r.label} can't be less than ${r.min.toLocaleString('en-GB')}.`;
    else if (v > r.max) errors[k] = `${r.label} can't be more than ${r.max.toLocaleString('en-GB')}.`;
    else if (r.int && !Number.isInteger(v)) errors[k] = `${r.label} must be a whole number.`;
    else value[k] = v;
  }
  return { ok: Object.keys(errors).length === 0, errors, value };
}

export interface Prices { input: number; output: number; longContext?: ModelPrice['longContext'] }

export function validPrices(p: Prices): string | null {
  for (const [k, v] of [['Input price', p.input], ['Output price', p.output]] as const) {
    if (!Number.isFinite(v)) return `Enter the ${k.toLowerCase()}.`;
    if (v < 0) return `${k} can't be negative.`;
    if (v > 1_000) return `${k} looks too high: prices are per million tokens.`;
  }
  return null;
}

export interface CostResult {
  requestsPerMonth: number;
  inputTokensMonth: number;
  outputTokensMonth: number;
  /** Prices actually used, after any long-context tier. */
  inputPrice: number;
  outputPrice: number;
  longContextApplied: boolean;
  costPerRequest: number;
  inputCostMonth: number;
  outputCostMonth: number;
  /** Before discount and margin. */
  listCostMonth: number;
  /** After discount, before margin. */
  discountedMonth: number;
  /** After discount and margin: the figure to budget. */
  budgetMonth: number;
  budgetYear: number;
}

/** Monthly and yearly cost of one model at the given usage. */
export function calculateCost(u: UsageInput, p: Prices): CostResult {
  const longContextApplied = !!p.longContext && u.inputTokens > p.longContext.above;
  const inputPrice = longContextApplied ? p.longContext!.input : p.input;
  const outputPrice = longContextApplied ? p.longContext!.output : p.output;
  const requestsPerMonth = u.requestsPerDay * u.daysPerMonth;
  const inputTokensMonth = requestsPerMonth * u.inputTokens;
  const outputTokensMonth = requestsPerMonth * u.outputTokens;
  const inputCostMonth = (inputTokensMonth / 1_000_000) * inputPrice;
  const outputCostMonth = (outputTokensMonth / 1_000_000) * outputPrice;
  const listCostMonth = inputCostMonth + outputCostMonth;
  const discountedMonth = listCostMonth * (1 - u.discountPercent / 100);
  const budgetMonth = discountedMonth * (1 + u.bufferPercent / 100);
  return {
    requestsPerMonth,
    inputTokensMonth,
    outputTokensMonth,
    inputPrice,
    outputPrice,
    longContextApplied,
    costPerRequest: (u.inputTokens * inputPrice + u.outputTokens * outputPrice) / 1_000_000,
    inputCostMonth,
    outputCostMonth,
    listCostMonth,
    discountedMonth,
    budgetMonth,
    budgetYear: budgetMonth * 12,
  };
}

/** Every listed model at the same usage, cheapest first. */
export function compareModels(u: UsageInput, list: ModelPrice[] = models) {
  return list
    .map((model) => ({ model, result: calculateCost(u, model) }))
    .sort((a, b) => a.result.budgetMonth - b.result.budgetMonth || a.model.name.localeCompare(b.model.name));
}

/** US dollars for display: 4 decimals below 1 cent, cents below $100, whole dollars above. */
export function usd(n: number): string {
  const neg = n < 0;
  const a = Math.abs(n);
  const digits = a === 0 ? 2 : a < 0.01 ? 4 : a < 100 ? 2 : 0;
  return `${neg ? '−' : ''}$${a.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}
