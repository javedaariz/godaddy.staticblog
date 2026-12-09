import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSoftware, suitability, mergeFacts, type FinderPlanV2, type FinderQuery, type Group } from '../src/lib/software-finder.ts';
import { finderPlans, featureGroupOf, featureLabels } from '../src/data/finder-plans.ts';
import { finderWeights } from '../src/data/scoring.ts';
import { products, productById } from '../src/data/products.ts';
import { softwarePlans } from '../src/data/software-plans.ts';

const groups: Record<string, Group> = { invoices: 'feature', receipts: 'feature', vatReturns: 'feature', bankFeeds: 'integration', twoFactor: 'security', cloud: 'hosting' };
const W = finderWeights.map((w) => ({ key: w.key, weight: w.weight }));
const mk = (id: string, price: number | null, features: Record<string, boolean | null> = {}, extra: Partial<FinderPlanV2> = {}): FinderPlanV2 => ({
  id, product: id, plan: 'p', jobs: ['accounting'], limits: [], sources: [],
  pricing: { name: id, billing: 'monthly', price, pricesIncludeVat: false, includedSeats: 1, extraSeat: 500 },
  features, ...extra,
});
const q = (o: Partial<FinderQuery> = {}): FinderQuery => ({ job: 'accounting', budget: 2000, seats: 1, vat: 'ex', must: [], nice: [], ...o });

test('mandatory requirement confirmed missing is never eligible, however cheap', () => {
  const r = findSoftware([mk('cheap', 0, { vatReturns: false }), mk('ok', 1500, { vatReturns: true })], q({ must: ['vatReturns'] }), groups, W, featureLabels);
  assert.deepEqual(r.eligible.map((x) => x.plan.id), ['ok']);
  assert.equal(r.notEligible[0].plan.id, 'cheap');
  assert.deepEqual(r.notEligible[0].why.unmet, ['VAT returns to HMRC']);
});

test('unconfirmed mandatory requirement goes to needs checking, not eligible', () => {
  const r = findSoftware([mk('a', 500, { vatReturns: null })], q({ must: ['vatReturns'] }), groups, W);
  assert.equal(r.eligible.length, 0);
  assert.equal(r.needsChecking.length, 1);
  assert.match(r.needsChecking[0].why.unknown[0], /required/);
});

test('optional features affect ranking but never eligibility', () => {
  const plans = [mk('plain', 1000, { invoices: true }), mk('rich', 1000, { invoices: true, receipts: true, bankFeeds: true })];
  const r = findSoftware(plans, q({ must: ['invoices'], nice: ['receipts', 'bankFeeds'] }), groups, W);
  assert.deepEqual(r.eligible.map((x) => x.plan.id), ['rich', 'plain']);
  assert.ok(r.eligible[0].score! > r.eligible[1].score!);
  assert.deepEqual(r.eligible[1].why.niceMissing, []);
  assert.deepEqual(r.eligible[1].why.unknown, ['receipts', 'bankFeeds']);
});

test('cheaper plan ranks higher when everything else is equal', () => {
  const r = findSoftware([mk('dear', 1800), mk('cheap', 600)], q(), groups, W);
  assert.deepEqual(r.eligible.map((x) => x.plan.id), ['cheap', 'dear']);
});

test('weights are configurable: zero budget weight makes price irrelevant to ranking', () => {
  const plans = [mk('dear', 1800, { receipts: true }), mk('cheap', 600, { receipts: false })];
  const onlyFeatures = [{ key: 'features', weight: 100 }];
  const r = findSoftware(plans, q({ nice: ['receipts'] }), groups, onlyFeatures);
  assert.equal(r.eligible[0].plan.id, 'dear');
  assert.equal(r.eligible[0].score, 100);
});

test('over budget plans are not eligible; closest alternatives explain the gap', () => {
  const r = findSoftware([mk('a', 2500), mk('b', 3000), mk('c', 900, { vatReturns: false })], q({ budget: 2000, must: ['vatReturns'] }), groups, W);
  assert.equal(r.eligible.length, 0);
  // a and b: vatReturns unknown -> needs checking; c: confirmed missing
  assert.equal(r.needsChecking.length, 2);
  assert.equal(r.alternatives[0].plan.id, 'c');
  assert.deepEqual(r.alternatives[0].why.unmet, ['vatReturns']);
});

test('closest alternative by budget gap when requirements are met', () => {
  const r = findSoftware([mk('a', 2500), mk('b', 2100)], q({ budget: 2000 }), groups, W);
  assert.equal(r.eligible.length, 0);
  assert.deepEqual(r.alternatives.map((x) => [x.plan.id, x.overBy]), [['b', 100], ['a', 500]]);
});

test('team size: seat limit is a hard fail; extra users cost and lower team score', () => {
  const capped = mk('capped', 500, {}, { pricing: { name: 'c', billing: 'monthly', price: 500, pricesIncludeVat: false, includedSeats: 1, maxSeats: 1 } });
  const perSeat = mk('perseat', 500);
  const r = findSoftware([capped, perSeat], q({ seats: 3, budget: 5000 }), groups, W);
  assert.equal(r.notEligible[0].plan.id, 'capped');
  const e = r.eligible[0];
  assert.equal(e.costs.monthly, 1500);
  assert.equal(e.costs.perUserMonthly, 500);
  assert.ok(e.parts.team < 1);
  assert.deepEqual(e.costs.extras, ['2 extra users']);
});

test('business type restriction is a hard rule only when the provider publishes one', () => {
  const st = mk('soletrader', 500, {}, { suitableFor: ['sole-trader'] });
  const open = mk('open', 700);
  const r = findSoftware([st, open], q({ businessType: 'limited-company' }), groups, W);
  assert.deepEqual(r.eligible.map((x) => x.plan.id), ['open']);
  assert.match(r.notEligible[0].why.unmet[0], /business type/);
});

test('free / paid preference', () => {
  const free = mk('free', 0, {}, { pricing: { name: 'f', free: true, billing: 'monthly', price: 0, pricesIncludeVat: false, includedSeats: 1 } });
  const paid = mk('paid', 500);
  assert.deepEqual(findSoftware([free, paid], q({ pricePref: 'free' }), groups, W).eligible.map((x) => x.plan.id), ['free']);
  assert.deepEqual(findSoftware([free, paid], q({ pricePref: 'paid' }), groups, W).eligible.map((x) => x.plan.id), ['paid']);
});

test('promotional and post-promotion cost are both reported', () => {
  const p = mk('promo', 1900);
  p.pricing.promo = { price: 190, periods: 6 };
  const r = findSoftware([p], q(), groups, W);
  const c = r.eligible[0].costs;
  assert.equal(c.monthly, 1900);
  assert.equal(c.promoMonthly, 190);
  assert.equal(c.promoMonths, 6);
  assert.equal(c.firstYear, 190 * 6 + 1900 * 6);
});

test('zero budget only admits free plans; unknown price is never free', () => {
  const free = mk('free', 0, {}, { pricing: { name: 'f', free: true, billing: 'monthly', price: 0, pricesIncludeVat: false, includedSeats: 1 } });
  const r = findSoftware([free, mk('unknown', null), mk('paid', 100)], q({ budget: 0 }), groups, W);
  assert.deepEqual(r.eligible.map((x) => x.plan.id), ['free']);
  assert.equal(r.needsChecking[0].plan.id, 'unknown');
  assert.equal(r.overBudget[0].plan.id, 'paid');
});

test('suitability stays within 0-100 for extreme inputs', () => {
  const p = mk('a', 100);
  for (const budget of [0, 1, 100, 10_000_000]) {
    const r = findSoftware([p], q({ budget }), groups, W);
    for (const x of r.eligible) assert.ok(x.score! >= 0 && x.score! <= 100, String(budget));
  }
  const s = suitability(p, { complete: true, missing: [], seatProblem: null, billing: 'monthly', vat: 'ex', initialDue: 100, firstYear: 1200, breakdown: [], regularAnnual: 1200, regularMonthly: 100, extraSeats: 0 }, q({ budget: 100 }), groups, W);
  assert.ok(s.score >= 50 && s.score <= 100);
});

test('product facts flow into plans unless the plan overrides them', () => {
  assert.deepEqual(mergeFacts({ cloud: true, twoFactor: null }, { twoFactor: true, cloud: undefined }), { cloud: true, twoFactor: true });
  for (const p of finderPlans) assert.ok(productById[p.productId!] || p.productId === undefined, p.id);
});

// ---------- Catalogue integrity ----------
test('every plan belongs to a catalogue product and its price history ends at the current price', () => {
  for (const p of softwarePlans) {
    assert.ok(productById[p.productId], `${p.id}: unknown product ${p.productId}`);
    const last = p.priceHistory.at(-1)!;
    assert.ok(last, `${p.id}: has history`);
    assert.equal(last.price, p.pricing.price, `${p.id}: history price`);
    assert.deepEqual(last.promo, p.pricing.promo ?? null, `${p.id}: history promo`);
    assert.equal(last.pricesIncludeVat, p.pricing.pricesIncludeVat, `${p.id}: history VAT`);
    const dates = p.priceHistory.map((h) => h.date);
    assert.deepEqual([...dates].sort(), dates, `${p.id}: history in date order`);
  }
});

test('catalogue uses explicit unknowns and valid statuses', () => {
  for (const p of products) {
    for (const k of ['freePlan', 'freeTrial', 'ukAvailable', 'securityUrl', 'privacyUrl', 'pricingSource', 'lastVerified'] as const) {
      assert.notEqual(p[k], undefined, `${p.id}.${k} must be a value or null`);
    }
    assert.match(p.website, /^https:\/\//);
    if (p.verification === 'verified') assert.ok(p.lastVerified && p.pricingSource, `${p.id}: verified needs source and date`);
  }
});

test('real data: limited company needing VAT returns gets no sole-trader-only plans', () => {
  const r = findSoftware(finderPlans, { job: 'accounting', budget: 5000, seats: 1, vat: 'ex', must: ['vatReturns'], nice: [], businessType: 'limited-company' }, featureGroupOf, W, featureLabels);
  for (const x of r.eligible) assert.ok(!x.plan.suitableFor || x.plan.suitableFor.includes('limited-company'), x.plan.id);
  assert.ok(r.eligible.some((x) => x.plan.id === 'xero-ignite'));
});
