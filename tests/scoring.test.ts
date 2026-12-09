import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewCriteria, finderWeights, categoryCriteria, total } from '../src/data/scoring.ts';

test('default review weights match the published methodology and add up to 100', () => {
  assert.equal(total(reviewCriteria), 100);
  assert.deepEqual(reviewCriteria.map((c) => [c.key, c.weight]), [['features', 25], ['value', 25], ['ease', 15], ['security', 15], ['integrations', 10], ['support', 10]]);
});

test('finder weights add up to 100', () => {
  assert.equal(total(finderWeights), 100);
  assert.deepEqual(finderWeights.map((c) => [c.key, c.weight]), [['features', 35], ['budget', 25], ['team', 15], ['security', 15], ['integrations', 10]]);
});

test('every category methodology adds up to 100 with unique keys', () => {
  for (const [cat, list] of Object.entries(categoryCriteria)) {
    assert.equal(total(list), 100, cat);
    assert.equal(new Set(list.map((c) => c.key)).size, list.length, cat);
  }
});
