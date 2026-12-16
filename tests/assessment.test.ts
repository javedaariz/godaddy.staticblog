import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aiReadiness, modernisation, scoreAssessment, checkAssessment, type Assessment, type Answers } from '../src/lib/assessment.ts';

const all = (a: Assessment, pick: (q: Assessment['questions'][number]) => number): Answers => Object.fromEntries(a.questions.map((q) => [q.id, pick(q)]));

test('question sets are well formed', () => {
  assert.deepEqual(checkAssessment(aiReadiness), []);
  assert.deepEqual(checkAssessment(modernisation), []);
});

test('incomplete answers give no overall score', () => {
  const r = scoreAssessment(aiReadiness, { g1: 3 });
  assert.equal(r.complete, false);
  assert.equal(r.answered, 1);
  assert.equal(r.overall, null);
  assert.equal(r.band, null);
  assert.deepEqual(r.priorities, []);
});

test('out-of-range answers are ignored', () => {
  const r = scoreAssessment(aiReadiness, { g1: 7, g2: -1, d1: 1.5 });
  assert.equal(r.answered, 0);
});

test('all best answers: readiness 100 and ready to scale, no priorities', () => {
  // Answers hold the points of the chosen option.
  const s = scoreAssessment(aiReadiness, all(aiReadiness, () => 3));
  assert.equal(s.overall, 100);
  assert.equal(s.band?.title, 'Ready to scale');
  assert.deepEqual(s.priorities, []);
});

test('all worst answers: readiness 0, foundations first, two priorities', () => {
  const s = scoreAssessment(aiReadiness, all(aiReadiness, () => 0));
  assert.equal(s.overall, 0);
  assert.equal(s.band?.title, 'Build the foundations first');
  assert.equal(s.priorities.length, 2);
});

test('overall is the average of dimensions, not of questions', () => {
  // Data has 3 questions, goals 2. Max data only: data 100, others 0 → 100 / 6 dimensions = 17.
  const a = all(aiReadiness, (q) => (q.dimension === 'data' ? 3 : 0));
  const s = scoreAssessment(aiReadiness, a);
  assert.equal(s.overall, 17);
  assert.equal(s.dimensions.find((d) => d.dimension.id === 'data')?.score, 100);
});

test('band boundaries', () => {
  // Hand-built: one dimension, two questions.
  const mini: Assessment = {
    id: 't', direction: 'ready',
    dimensions: [{ id: 'x', name: 'X', advice: '' }],
    questions: ['a', 'b'].map((id) => ({ id, dimension: 'x', text: id, options: [{ label: '0', points: 0 }, { label: '1', points: 1 }, { label: '2', points: 2 }, { label: '3', points: 3 }] })),
    bands: [{ min: 70, title: 'high', summary: '' }, { min: 45, title: 'mid', summary: '' }, { min: 0, title: 'low', summary: '' }],
  } as Assessment;
  assert.equal(scoreAssessment(mini, { a: 2, b: 1 }).overall, 50);
  assert.equal(scoreAssessment(mini, { a: 2, b: 1 }).band?.title, 'mid');
  assert.equal(scoreAssessment(mini, { a: 3, b: 2 }).band?.title, 'high'); // 83
  assert.equal(scoreAssessment(mini, { a: 1, b: 1 }).band?.title, 'low'); // 33
});

test('modernisation: higher means more urgent, priorities are the highest scores', () => {
  const worst = scoreAssessment(modernisation, all(modernisation, () => 3));
  assert.equal(worst.overall, 100);
  assert.match(worst.band!.title, /^High priority/);
  const healthy = scoreAssessment(modernisation, all(modernisation, () => 0));
  assert.equal(healthy.overall, 0);
  assert.match(healthy.band!.title, /^Low priority/);
  assert.deepEqual(healthy.priorities, []);
  const mixed = scoreAssessment(modernisation, all(modernisation, (q) => (q.dimension === 'support' ? 3 : q.dimension === 'skills' ? 2 : 0)));
  assert.deepEqual(mixed.priorities.map((p) => p.dimension.id), ['support', 'skills']);
});
