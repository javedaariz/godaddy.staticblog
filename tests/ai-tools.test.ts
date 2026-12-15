import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aiTools, aiCategories, aiCategoryKeys, validateAiTool, type AiTool } from '../src/data/ai-tools.ts';

test('taxonomy has the 19 categories from the brief', () => {
  assert.equal(aiCategoryKeys.length, 19);
  for (const k of aiCategoryKeys) assert.ok(aiCategories[k].label.length > 3);
});

test('every AI tool record is valid', () => {
  const problems = aiTools.flatMap((t) => validateAiTool(t, aiTools));
  assert.deepEqual(problems, []);
});

test('slugs are unique', () => {
  assert.equal(new Set(aiTools.map((t) => t.slug)).size, aiTools.length);
});

test('every published record has a verified date and official sources', () => {
  for (const t of aiTools.filter((x) => x.editorial === 'published')) {
    assert.ok(t.lastVerified, t.slug);
    assert.ok(t.sources.length > 0, t.slug);
  }
});

test('no record claims hands-on testing (none has been done yet)', () => {
  assert.deepEqual(aiTools.filter((t) => t.assessment === 'hands-on').map((t) => t.slug), []);
});

const base: AiTool = structuredClone(aiTools[0]);

test('validator rejects a priced plan without an ISO checked date', () => {
  const t = structuredClone(base);
  t.plans[1].source = { ...t.plans[1].source, checked: 'last week' };
  assert.ok(validateAiTool(t).some((m) => m.includes('ISO checked date')));
});

test('validator rejects fractional prices and http sources', () => {
  const t = structuredClone(base);
  t.plans[1].price = 19.99;
  t.sources = [{ title: 'x', url: 'http://example.com', checked: '2026-12-15' }];
  const p = validateAiTool(t);
  assert.ok(p.some((m) => m.includes('whole number')));
  assert.ok(p.some((m) => m.includes('must be https')));
});

test('validator rejects hands-on without notes and published without limitations', () => {
  const t = structuredClone(base);
  t.assessment = 'hands-on';
  t.limitations = [];
  const p = validateAiTool(t);
  assert.ok(p.some((m) => m.includes('handsOnNotes')));
  assert.ok(p.some((m) => m.includes('limitation')));
});

test('validator rejects unknown alternatives and a free plan contradiction', () => {
  const t = structuredClone(base);
  t.alternatives = ['does-not-exist'];
  t.freePlan = false;
  const p = validateAiTool(t, aiTools);
  assert.ok(p.some((m) => m.includes('does not exist')));
  assert.ok(p.some((m) => m.includes('contradicts')));
});

import { reservedSlugs, liveTools, populatedCategories, formatPrice, priceSummary, filterTokens, parseCompare, lowestPaidMonthly } from '../src/lib/ai-tools.ts';

test('no tool uses a reserved /ai-tools/ page slug', () => {
  for (const t of aiTools) assert.ok(!reservedSlugs.includes(t.slug), t.slug);
});

test('only published or needs-update records are live', () => {
  assert.ok(liveTools().every((t) => t.editorial === 'published' || t.editorial === 'needs-update'));
  assert.ok(!liveTools().some((t) => t.slug === 'chatgpt'));
});

test('populated categories only include categories with a live tool', () => {
  const cats = populatedCategories();
  assert.ok(cats.includes('automation'));
  assert.ok(!cats.includes('video'));
});

test('formatPrice keeps the published currency and never invents a figure', () => {
  assert.equal(formatPrice({ price: 2000, currency: 'USD', billing: 'month', perUser: false }), '$20/month');
  assert.equal(formatPrice({ price: 1999, currency: 'USD', billing: 'month', perUser: true }), '$19.99 per user/month');
  assert.equal(formatPrice({ price: 2000, currency: 'EUR', billing: 'month', perUser: false }), '€20/month');
  assert.equal(formatPrice({ price: null, currency: 'GBP', billing: 'month', perUser: null }), 'Price not confirmed');
  assert.equal(formatPrice({ price: 0, currency: 'GBP', billing: 'month', perUser: null }), 'Free');
});

test('price summaries', () => {
  const by = (s: string) => aiTools.find((t) => t.slug === s)!;
  assert.equal(priceSummary(by('zapier')), 'Free plan · paid from $19.99/month');
  assert.equal(priceSummary(by('ollama')), 'Open-source software');
  assert.equal(lowestPaidMonthly(by('n8n'))?.name, 'Starter (hosted)');
});

test('filter tokens', () => {
  const t = filterTokens(aiTools.find((x) => x.slug === 'ollama')!).split(' ');
  for (const k of ['api', 'open-source', 'private', 'deploy-local', 'aud-developers', 'cat-local-open-source']) assert.ok(t.includes(k), k);
  assert.ok(!t.includes('free'));
});

test('compare links accept at most four known live tools', () => {
  assert.deepEqual(parseCompare('claude,ZAPIER,zapier,nope,chatgpt,n8n,ollama,github-copilot'), ['claude', 'zapier', 'n8n', 'ollama']);
  assert.deepEqual(parseCompare(null), []);
  assert.deepEqual(parseCompare('<script>'), []);
});

test('added records: Gemini, ElevenLabs and Notion are live with sourced prices', () => {
  const live = liveTools().map((t) => t.slug);
  for (const s of ['gemini', 'elevenlabs', 'notion']) assert.ok(live.includes(s), s);
  const el = aiTools.find((t) => t.slug === 'elevenlabs')!;
  assert.ok(el.plans.every((p) => p.source.url.startsWith('https://elevenlabs.io/')));
  assert.ok(populatedCategories().includes('voice'));
});
