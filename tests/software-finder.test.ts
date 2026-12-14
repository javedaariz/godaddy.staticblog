import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchPlans, legacySoftwarePriorities, type FinderPlan } from '../src/lib/software-finder.ts';
import { softwarePlans } from '../src/data/software-plans.ts';

const mk = (id: string, price: number | null, extra: Partial<FinderPlan> = {}): FinderPlan => ({
  id, product: id, plan: 'p', jobs: ['accounting'], limits: [], sources: [],
  pricing: { name: id, billing: 'monthly', price, pricesIncludeVat: false, includedSeats: 1 },
  features: { mtdIt: true, vatReturns: false }, ...extra,
});

test('exact budget match is included', () => {
  const m = matchPlans([mk('a', 1000)], { job: 'accounting', budget: 1000, seats: 1, vat: 'ex', required: [] });
  assert.equal(m.fits.length, 1);
});

test('budget uses the regular price after the promotion, not the promo price', () => {
  const p = mk('a', 1900, {});
  p.pricing.promo = { price: 190, periods: 6 };
  const m = matchPlans([p], { job: 'accounting', budget: 1000, seats: 1, vat: 'ex', required: [] });
  assert.equal(m.fits.length, 0);
  assert.equal(m.closest?.plan.id, 'a');
  assert.equal(m.closest!.result.regularMonthly! - 1000, 900);
});

test('VAT basis applies to the budget comparison', () => {
  const m = matchPlans([mk('a', 1000)], { job: 'accounting', budget: 1100, seats: 1, vat: 'inc', required: [] });
  assert.equal(m.fits.length, 0); // £12 inc VAT > £11
  assert.equal(m.closest!.result.regularMonthly, 1200);
});

test('missing price is never treated as free', () => {
  const m = matchPlans([mk('q', null)], { job: 'accounting', budget: 0, seats: 1, vat: 'ex', required: [] });
  assert.equal(m.fits.length, 0);
  assert.equal(m.unknown.length, 1);
});

test('feature confirmed missing fails; unconfirmed is unknown', () => {
  const plans = [mk('a', 500), mk('b', 500, { features: { mtdIt: null, vatReturns: true } })];
  const m = matchPlans(plans, { job: 'accounting', budget: 2000, seats: 1, vat: 'ex', required: ['vatReturns'] });
  assert.deepEqual(m.fails.map((x) => x.plan.id), ['a']);
  assert.deepEqual(m.unknown.map((x) => x.plan.id), []);
  assert.deepEqual(m.fits.map((x) => x.plan.id), ['b']);
  const m2 = matchPlans(plans, { job: 'accounting', budget: 2000, seats: 1, vat: 'ex', required: ['mtdIt', 'vatReturns'] });
  assert.equal(m2.fits.length, 0);
  assert.equal(m2.unmet.find((u) => u.feature === 'vatReturns')?.count, 1);
  assert.equal(m2.unmet.find((u) => u.feature === 'mtdIt')?.count, 1);
});

test('seat restriction and unknown seats for a team', () => {
  const plans = [mk('a', 500, {}), mk('b', 500)];
  plans[0].pricing.maxSeats = 1;
  plans[1].pricing.includedSeats = null;
  const m = matchPlans(plans, { job: 'accounting', budget: 2000, seats: 3, vat: 'ex', required: [] });
  assert.equal(m.fails.length, 1);
  assert.equal(m.unknown.length, 1);
  assert.equal(m.unmet[0].kind, 'seats');
  assert.equal(m.unmet[0].count, 2);
});

test('no coverage for a job', () => {
  const m = matchPlans([mk('a', 500)], { job: 'booking', budget: 2000, seats: 1, vat: 'ex', required: [] });
  assert.equal(m.total, 0);
});

test('cheapest fits first', () => {
  const m = matchPlans([mk('b', 900), mk('a', 500), mk('free', 0, { pricing: { name: 'f', free: true, billing: 'monthly', price: 0, pricesIncludeVat: null, includedSeats: 1 } })], { job: 'accounting', budget: 2000, seats: 1, vat: 'ex', required: [] });
  assert.deepEqual(m.fits.map((x) => x.plan.id), ['free', 'a', 'b']);
});

test('legacy ?p= values map to new filters', () => {
  assert.deepEqual(legacySoftwarePriorities(['mtd', 'beginner', 'vat']), { features: ['mtdIt', 'vatReturns'], freeOnly: false });
  assert.equal(legacySoftwarePriorities(['free']).freeOnly, true);
});

test('real data: every verified price has a source and a check date; unknowns stay null', () => {
  for (const p of softwarePlans) {
    if (p.pricing.price !== null && !p.pricing.free) assert.ok(p.sources.length > 0, p.id);
    for (const s of p.sources) assert.match(s.checked, /^\d{4}-\d{2}-\d{2}$/);
  }
  const qb = softwarePlans.find((p) => p.id === 'quickbooks-sole-trader')!;
  assert.equal(qb.pricing.price, null);
});

test('real data: accounting, sole trader, £20 ex VAT, needs MTD', () => {
  const m = matchPlans(softwarePlans as unknown as FinderPlan[], { job: 'accounting', budget: 2000, seats: 1, vat: 'ex', required: ['mtdIt'] });
  assert.deepEqual(m.fits.map((x) => x.plan.id), [
    'clear-books-sole-trader-free', 'sage-sole-trader-free', 'clear-books-sole-trader', 'xero-simple', 'sage-sole-trader',
    'clear-books-sole-trader-plus', 'freeagent-sole-trader-annual', 'xero-ignite', 'freeagent-sole-trader-monthly',
  ]);
});
