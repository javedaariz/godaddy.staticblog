import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateRoi, validate, defaults, type RoiInput } from '../src/lib/roi.ts';

const base: RoiInput = { ...defaults };

test('worked example matches hand calculation', () => {
  // 1 person × 5 h × 60% × 46 weeks = 138 h; minus 12 h maintenance = 126 h; × £30 = £3,780
  const r = calculateRoi(base);
  assert.equal(r.grossHoursYear, 138);
  assert.equal(r.netHoursYear, 126);
  assert.equal(r.productivityValueYear, 378_000);
  // Cash: 25% of £3,780 = £945. Costs: £20×12 = £240 + setup 6 h × £30 = £180 → £420
  assert.equal(r.cashSavingsYear, 94_500);
  assert.equal(r.setupTotal, 18_000);
  assert.equal(r.firstYearCosts, 42_000);
  assert.equal(r.netCashFirstYear, 52_500);
  assert.equal(r.netValueFirstYear, 378_000 - 42_000);
  // Monthly net cash = 945/12 - 20 = £58.75; payback = 180 / 58.75 = 3.06 → 3.1 months
  assert.equal(r.paybackMonths, 3.1);
  assert.equal(r.cashRoiFirstYearPercent, 125);
});

test('productivity value is never reported as cash: 0% conversion means no cash savings', () => {
  const r = calculateRoi({ ...base, cashConversionPercent: 0 });
  assert.ok(r.productivityValueYear > 0);
  assert.equal(r.cashSavingsYear, 0);
  assert.equal(r.paybackMonths, null);
  assert.ok(r.netCashFirstYear < 0);
});

test('cancelled costs count as cash even with no time saved', () => {
  const r = calculateRoi({ ...base, hoursPerWeek: 0, maintenanceHoursPerMonth: 0, setupHours: 0, directSavingsMonthly: 5000 });
  assert.equal(r.productivityValueYear, 0);
  assert.equal(r.cashSavingsYear, 60_000);
  assert.equal(r.netCashOngoingYear, 60_000 - 24_000);
  assert.equal(r.paybackMonths, 0);
});

test('maintenance larger than savings gives negative hours and reduces cash', () => {
  const r = calculateRoi({ ...base, hoursPerWeek: 0.1, maintenanceHoursPerMonth: 10 });
  assert.ok(r.netHoursYear < 0);
  assert.ok(r.productivityValueYear < 0);
  assert.ok(r.cashSavingsYear < 0);
  assert.equal(r.paybackMonths, null);
});

test('zero costs: no ROI percentage, no division by zero', () => {
  const r = calculateRoi({ ...base, toolMonthly: 0, setupCost: 0, setupHours: 0 });
  assert.equal(r.firstYearCosts, 0);
  assert.equal(r.cashRoiFirstYearPercent, null);
  assert.equal(r.paybackMonths, 0);
});

test('validation rejects missing, negative, too large and non-integer values', () => {
  const v = validate({ ...base, people: 1.5, hoursPerWeek: -1, automationPercent: 101, hourlyCost: NaN, workingWeeks: 60 });
  assert.equal(v.ok, false);
  assert.ok(v.errors.people && v.errors.hoursPerWeek && v.errors.automationPercent && v.errors.hourlyCost && v.errors.workingWeeks);
  assert.equal(validate({}).ok, false);
  assert.equal(validate(base).ok, true);
  assert.ok(validate({ ...base, toolMonthly: Infinity }).errors.toolMonthly);
});

test('extreme but valid inputs stay finite', () => {
  const r = calculateRoi({ people: 1000, hoursPerWeek: 80, automationPercent: 100, hourlyCost: 100_000, workingWeeks: 52, toolMonthly: 10_000_000, setupCost: 100_000_000, setupHours: 10_000, maintenanceHoursPerMonth: 1000, cashConversionPercent: 100, directSavingsMonthly: 10_000_000 });
  for (const [k, v] of Object.entries(r)) if (v !== null) assert.ok(Number.isFinite(v), k);
});
