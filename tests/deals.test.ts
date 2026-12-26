import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveDeals } from '../src/lib/deals.ts';
import { deals } from '../src/data/deals.ts';
import { softwarePlans } from '../src/data/software-plans.ts';

const entry = { planId: 'sage-sole-trader', confirmed: '2026-12-26', ends: null };

test('a deal takes its prices from the plan record', () => {
  const [d] = liveDeals([entry], softwarePlans, new Date('2026-12-27'));
  const p = softwarePlans.find((x) => x.id === entry.planId)!.pricing;
  assert.equal(d.regularPrice, p.price);
  assert.equal(d.offerPrice, p.promo!.price);
  assert.equal(d.percentOff, 90);
  assert.equal(d.duration, 'for 3 months');
});

test('a deal expires 30 days after it was confirmed, or after its last day if sooner', () => {
  assert.equal(liveDeals([entry], softwarePlans, new Date('2027-01-24')).length, 1);
  assert.equal(liveDeals([entry], softwarePlans, new Date('2027-01-25')).length, 0);
  assert.equal(liveDeals([{ ...entry, ends: '2026-12-31' }], softwarePlans, new Date('2026-12-31T20:00:00Z')).length, 1);
  assert.equal(liveDeals([{ ...entry, ends: '2026-12-31' }], softwarePlans, new Date('2027-01-01')).length, 0);
});

test('a deal without an introductory price fails the build', () => {
  assert.throws(() => liveDeals([{ ...entry, planId: 'nope' }], softwarePlans), /nope/);
  assert.throws(() => liveDeals([{ ...entry, planId: 'sage-sole-trader-free' }], softwarePlans));
});

test('entries in src/data/deals.ts are well formed', () => {
  assert.doesNotThrow(() => liveDeals(deals, softwarePlans, new Date('2026-12-26')));
});
