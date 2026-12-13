import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeCalc, encodeCalc, plainSummary, sameSiteUrl, samePlan, MAX_SUMMARY } from '../src/lib/share.ts';
import type { PlanPrice } from '../src/lib/pricing.ts';

const plan: PlanPrice = {
  name: 'My plan £',
  free: false,
  billing: 'monthly',
  price: 1900,
  pricesIncludeVat: false,
  includedSeats: 1,
  extraSeat: 500,
  promo: { price: 950, periods: 3 },
  addOns: [{ name: 'Receipts', amount: 300, per: 'month', perUser: true }],
};

test('unedited checked plans make a short, readable link', () => {
  const q = encodeCalc({ seats: 1, vat: 'ex', cards: [{ preset: 'a-plan', plan: null }, { preset: 'b-plan', plan: null }] });
  assert.equal(q, 'plans=a-plan%2Cb-plan');
  const back = decodeCalc('?' + q);
  assert.deepEqual(back, { seats: 1, vat: 'ex', cards: [{ preset: 'a-plan', plan: null }, { preset: 'b-plan', plan: null }] });
});

test('seats and VAT travel with the link', () => {
  const q = encodeCalc({ seats: 3, vat: 'inc', cards: [{ preset: 'a', plan: null }] });
  assert.deepEqual(decodeCalc(q), { seats: 3, vat: 'inc', cards: [{ preset: 'a', plan: null }] });
});

test('edited plans round-trip exactly, including non-ASCII names', () => {
  const q = encodeCalc({ seats: 2, vat: 'ex', cards: [{ preset: 'a', plan }, { preset: null, plan: { ...plan, name: 'Plan B', billing: 'annual', includedSeats: 'unlimited', promo: null, addOns: [] } }] });
  assert.match(q, /^calc=/);
  const back = decodeCalc(q);
  assert.equal(back.seats, 2);
  assert.equal(back.cards[0].preset, 'a');
  assert.deepEqual(back.cards[0].plan, plan);
  assert.equal(back.cards[1].preset, null);
  assert.equal(back.cards[1].plan!.billing, 'annual');
  assert.equal(back.cards[1].plan!.includedSeats, 'unlimited');
});

test('unknown prices stay unknown, never become £0', () => {
  const unknown: PlanPrice = { name: 'X', billing: 'monthly', price: null, pricesIncludeVat: null, includedSeats: null, extraSeat: null, promo: null, addOns: [] };
  const back = decodeCalc(encodeCalc({ seats: 1, vat: 'ex', cards: [{ preset: null, plan: unknown }] }));
  assert.equal(back.cards[0].plan!.price, null);
  assert.equal(back.cards[0].plan!.pricesIncludeVat, null);
  assert.equal(back.cards[0].plan!.includedSeats, null);
});

test('tampered or junk links are cleaned, not trusted', () => {
  assert.deepEqual(decodeCalc('?calc=%%%not-base64'), { seats: 1, vat: 'ex', cards: [] });
  assert.deepEqual(decodeCalc('?seats=-4&vat=maybe&plans=ok-id,<script>,A_B'), { seats: 1, vat: 'ex', cards: [{ preset: 'ok-id', plan: null }] });
  assert.equal(decodeCalc('?seats=9999').seats, 1);
  assert.equal(decodeCalc('?plans=a,b,c,d,e,f').cards.length, 4);
  const evil = Buffer.from(JSON.stringify({ v: 1, c: [{ s: 'x"><img>', p: { name: 'n'.repeat(500), price: -5, billing: 'weekly', extraSeat: 1.5, promo: { price: 100, periods: 99 }, addOns: [{ per: 'hour', amount: 1 }, { per: 'year', amount: 'lots' }] } }] })).toString('base64url');
  const c = decodeCalc('?calc=' + evil).cards[0];
  assert.equal(c.preset, null);
  assert.equal(c.plan!.name.length, 80);
  assert.equal(c.plan!.price, null);
  assert.equal(c.plan!.billing, 'monthly');
  assert.equal(c.plan!.extraSeat, null);
  assert.equal(c.plan!.promo, null);
  assert.deepEqual(c.plan!.addOns, [{ name: 'Extra charge', amount: null, per: 'year', perUser: false }]);
  assert.equal(decodeCalc('?calc=' + 'A'.repeat(9000)).cards.length, 0);
});

test('samePlan ignores fields the calculator cannot edit, notices real edits', () => {
  assert.ok(samePlan(plan, { ...plan, maxSeats: 5 }));
  assert.ok(samePlan({ ...plan, addOns: [{ name: 'Receipts', amount: 300, per: 'month' }] }, { ...plan, addOns: [{ name: 'Receipts', amount: 300, per: 'month', perUser: false }] }));
  assert.ok(!samePlan(plan, { ...plan, price: 2000 }));
  assert.ok(!samePlan(plan, null));
});

test('only links to this site are shared', () => {
  const o = 'https://www.suggestionsblog.co.uk';
  assert.equal(sameSiteUrl('/find/?niche=software#x', o), 'https://www.suggestionsblog.co.uk/find/?niche=software');
  assert.equal(sameSiteUrl('https://evil.example/find/', o), '');
  assert.equal(sameSiteUrl('javascript:alert(1)', o), '');
});

test('email summaries are plain text and capped', () => {
  assert.equal(plainSummary(['  <b>Hi</b>   there ', '', 'Line\u0007 two']), 'Hi there\nLine two');
  const long = plainSummary(['x'.repeat(5000)]);
  assert.equal(long.length, MAX_SUMMARY);
  assert.ok(long.endsWith('…'));
});
