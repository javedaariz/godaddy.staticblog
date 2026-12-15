import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateCost, compareModels, models, modelById, usageDefaults, validateUsage, validPrices, usd } from '../src/lib/ai-api-cost.ts';

test('worked example matches hand calculation', () => {
  // 200 requests × 22 days = 4,400 requests. Input 4,400 × 2,000 = 8.8M tokens × $2 = $17.60.
  // Output 4,400 × 500 = 2.2M tokens × $10 = $22. List $39.60; +20% margin = $47.52; × 12 = $570.24.
  const r = calculateCost(usageDefaults, { input: 2, output: 10 });
  assert.equal(r.requestsPerMonth, 4_400);
  assert.equal(r.inputTokensMonth, 8_800_000);
  assert.equal(r.outputTokensMonth, 2_200_000);
  assert.ok(Math.abs(r.inputCostMonth - 17.6) < 1e-9);
  assert.ok(Math.abs(r.outputCostMonth - 22) < 1e-9);
  assert.ok(Math.abs(r.listCostMonth - 39.6) < 1e-9);
  assert.ok(Math.abs(r.budgetMonth - 47.52) < 1e-9);
  assert.ok(Math.abs(r.budgetYear - 570.24) < 1e-9);
  // One request: 2,000 × $2/1M + 500 × $10/1M = $0.004 + $0.005 = $0.009
  assert.ok(Math.abs(r.costPerRequest - 0.009) < 1e-12);
});

test('discount applies before the safety margin', () => {
  const r = calculateCost({ ...usageDefaults, discountPercent: 50, bufferPercent: 0 }, { input: 2, output: 10 });
  assert.ok(Math.abs(r.discountedMonth - 19.8) < 1e-9);
  assert.ok(Math.abs(r.budgetMonth - 19.8) < 1e-9);
});

test('long-context price applies only above the threshold', () => {
  const haiku = modelById('claude-haiku-5-5')!;
  const at = calculateCost({ ...usageDefaults, inputTokens: 100_000 }, haiku);
  assert.equal(at.longContextApplied, false);
  assert.equal(at.inputPrice, 0.1);
  const above = calculateCost({ ...usageDefaults, inputTokens: 100_001 }, haiku);
  assert.equal(above.longContextApplied, true);
  assert.equal(above.inputPrice, 0.5);
  assert.equal(above.outputPrice, 2.5);
});

test('zero requests costs nothing but still shows a per-request price', () => {
  const r = calculateCost({ ...usageDefaults, requestsPerDay: 0 }, { input: 2, output: 10 });
  assert.equal(r.budgetMonth, 0);
  assert.ok(r.costPerRequest > 0);
});

test('comparison is sorted cheapest first and covers every model', () => {
  const rows = compareModels(usageDefaults);
  assert.equal(rows.length, models.length);
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i].result.budgetMonth >= rows[i - 1].result.budgetMonth);
});

test('price data is complete and sourced from the providers', () => {
  const ids = new Set<string>();
  for (const m of models) {
    assert.ok(!ids.has(m.id), `duplicate ${m.id}`);
    ids.add(m.id);
    assert.ok(m.input > 0 && m.output > 0, m.id);
    assert.ok(m.output >= m.input, `${m.id}: output is normally dearer than input`);
    assert.match(m.source, /^https:\/\/(claude\.com|developers\.openai\.com|ai\.google\.dev)\//);
    assert.match(m.verified, /^\d{4}-\d{2}-\d{2}$/);
    if (m.longContext) assert.ok(m.longContext.input > m.input && m.longContext.above > 0, m.id);
  }
});

test('validation catches bad usage and prices', () => {
  const v = validateUsage({ ...usageDefaults, requestsPerDay: -1, daysPerMonth: 40, inputTokens: 1.5, outputTokens: NaN });
  assert.equal(v.ok, false);
  assert.ok(v.errors.requestsPerDay && v.errors.daysPerMonth && v.errors.inputTokens && v.errors.outputTokens);
  assert.equal(validateUsage({ ...usageDefaults }).ok, true);
  assert.equal(validPrices({ input: 2, output: 10 }), null);
  assert.ok(validPrices({ input: -1, output: 10 }));
  assert.ok(validPrices({ input: 2, output: NaN }));
  assert.ok(validPrices({ input: 2, output: 5000 }));
});

test('dollar formatting', () => {
  assert.equal(usd(0), '$0.00');
  assert.equal(usd(0.009), '$0.0090');
  assert.equal(usd(47.52), '$47.52');
  assert.equal(usd(1234.4), '$1,234');
});
