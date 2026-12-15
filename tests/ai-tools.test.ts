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
