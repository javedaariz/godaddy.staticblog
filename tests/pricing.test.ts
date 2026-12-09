import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, fmt, parsePounds, type PlanPrice } from '../src/lib/pricing.ts';

const monthly: PlanPrice = { name: 'M', billing: 'monthly', price: 1900, pricesIncludeVat: false, includedSeats: 1 };

test('monthly plan, no promo, ex VAT', () => {
  const r = calculate(monthly, 1, 'ex');
  assert.equal(r.complete, true);
  assert.equal(r.firstYear, 22800);
  assert.equal(r.initialDue, 1900);
  assert.equal(r.regularMonthly, 1900);
  assert.equal(r.regularAnnual, 22800);
});

test('monthly promo: 50% off for 6 months', () => {
  const r = calculate({ ...monthly, promo: { price: 950, periods: 6 } }, 1, 'ex');
  assert.equal(r.firstYear, 950 * 6 + 1900 * 6); // 17,100
  assert.equal(r.initialDue, 950);
  assert.equal(r.regularMonthly, 1900);
});

test('promo longer than a year is capped at 12 months', () => {
  const r = calculate({ ...monthly, promo: { price: 100, periods: 18 } });
  assert.equal(r.firstYear, 1200);
  assert.equal(r.regularMonthly, 1900);
});

test('annual upfront with first-year promo', () => {
  const r = calculate({ name: 'A', billing: 'annual', price: 19000, pricesIncludeVat: false, includedSeats: 1, promo: { price: 9500, periods: 1 } });
  assert.equal(r.initialDue, 9500);
  assert.equal(r.firstYear, 9500);
  assert.equal(r.regularAnnual, 19000);
  assert.equal(r.regularMonthly, 1583); // 190 / 12 = 15.833…
});

test('VAT: ex-VAT input shown inc VAT, and inc-VAT input shown ex VAT, no double counting', () => {
  assert.equal(calculate(monthly, 1, 'inc').firstYear, 27360); // 22.80 × 12
  const inc: PlanPrice = { ...monthly, price: 2280, pricesIncludeVat: true };
  assert.equal(calculate(inc, 1, 'ex').firstYear, 22800);
  assert.equal(calculate(inc, 1, 'inc').firstYear, 27360);
});

test('genuinely free plan is £0 and complete', () => {
  const r = calculate({ name: 'F', free: true, billing: 'monthly', price: 0, pricesIncludeVat: null, includedSeats: 1 });
  assert.equal(r.complete, true);
  assert.equal(r.firstYear, 0);
  assert.equal(r.regularMonthly, 0);
});

test('missing price is unknown, never zero', () => {
  const r = calculate({ name: 'Q', billing: 'monthly', price: null, pricesIncludeVat: false, includedSeats: 1 });
  assert.equal(r.complete, false);
  assert.equal(r.firstYear, null);
  assert.equal(r.regularMonthly, null);
  assert.ok(r.missing.includes('the regular price'));
});

test('unknown VAT treatment makes a paid plan incomplete', () => {
  const r = calculate({ ...monthly, pricesIncludeVat: null });
  assert.equal(r.complete, false);
  assert.ok(r.missing.includes('whether prices include VAT'));
});

test('extra seats charged per period, included seats not double counted', () => {
  const r = calculate({ ...monthly, includedSeats: 2, extraSeat: 500 }, 5, 'ex');
  assert.equal(r.extraSeats, 3);
  assert.equal(r.firstYear, 1900 * 12 + 3 * 500 * 12);
  assert.equal(r.initialDue, 1900 + 1500);
  const annual = calculate({ ...monthly, billing: 'annual', price: 19000, includedSeats: 1, extraSeat: 5000 }, 3);
  assert.equal(annual.firstYear, 19000 + 2 * 5000);
});

test('unknown included seats: fine for one user, unknown for a team', () => {
  const p: PlanPrice = { ...monthly, includedSeats: null };
  assert.equal(calculate(p, 1).complete, true);
  const r = calculate(p, 3);
  assert.equal(r.complete, false);
  assert.ok(r.missing.includes('how many users are included'));
});

test('extra seats needed but price unknown', () => {
  const r = calculate({ ...monthly, includedSeats: 1, extraSeat: null }, 2);
  assert.equal(r.complete, false);
  assert.ok(r.missing.includes('the price of each extra user'));
});

test('max seats exceeded is a seat problem', () => {
  const r = calculate({ ...monthly, maxSeats: 1 }, 2);
  assert.equal(r.complete, false);
  assert.match(r.seatProblem ?? '', /up to 1 user/);
});

test('unlimited seats', () => {
  const r = calculate({ ...monthly, includedSeats: 'unlimited' }, 40);
  assert.equal(r.firstYear, 22800);
});

test('recurring and one-off add-ons, per user and flat', () => {
  const r = calculate({
    ...monthly,
    includedSeats: 'unlimited',
    addOns: [
      { name: 'Capture', amount: 500, per: 'month' },
      { name: 'Payroll', amount: 150, per: 'month', perUser: true },
      { name: 'Accounts', amount: 12000, per: 'year' },
      { name: 'Setup', amount: 5000, per: 'one-off' },
    ],
  }, 2);
  // base 22,800 + capture 6,000 + payroll 150×2×12 = 3,600 + accounts 12,000 + setup 5,000
  assert.equal(r.firstYear, 22800 + 6000 + 3600 + 12000 + 5000);
  assert.equal(r.regularAnnual, 22800 + 6000 + 3600 + 12000);
  assert.equal(r.initialDue, 1900 + 500 + 300 + 12000 + 5000);
});

test('add-on with unknown price', () => {
  const r = calculate({ ...monthly, addOns: [{ name: 'Mystery', amount: null, per: 'month' }] });
  assert.equal(r.complete, false);
});

test('parse and format', () => {
  assert.equal(parsePounds('£1,200.5'), 120050);
  assert.equal(parsePounds('7'), 700);
  assert.equal(parsePounds(''), null);
  assert.equal(parsePounds('abc'), null);
  assert.equal(parsePounds('1.234'), null);
  assert.equal(fmt(158333), '£1,583.33');
  assert.equal(fmt(0), '£0.00');
});

test('per-user cost divides the full cost, including extra seats', async () => {
  const { perUser } = await import('../src/lib/pricing.ts');
  const r = calculate({ name: 'T', billing: 'monthly', price: 1000, pricesIncludeVat: false, includedSeats: 1, extraSeat: 500 }, 3, 'ex');
  assert.equal(r.regularMonthly, 2000);
  assert.deepEqual(perUser(r, 3), { monthly: 667, firstYear: 8000 });
  assert.deepEqual(perUser({ regularMonthly: null, firstYear: null }, 3), { monthly: null, firstYear: null });
  assert.deepEqual(perUser(r, 0), { monthly: 2000, firstYear: 24000 });
});
