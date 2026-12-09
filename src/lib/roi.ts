// AI and automation ROI calculator. Pure functions, tested in tests/roi.test.ts.
//
// Separates two very different things:
// - Productivity value: hours freed × what an hour costs you. Real, but not money in the bank.
// - Cash savings: the part of that value you actually turn into money (because the freed time
//   goes on paid work, or replaces overtime, a hire or an outsourced service) plus any costs you
//   directly cancel. Only this side is used for cash payback and cash ROI.
//
// Money is integer pence. Hours are decimals. Nothing leaves the browser.

export interface RoiInput {
  /** People who do the task. */
  people: number;
  /** Hours each person spends on the task per week today. */
  hoursPerWeek: number;
  /** Share of that time the automation removes, 0-100. */
  automationPercent: number;
  /** Fully loaded cost of one hour of their time, pence. */
  hourlyCost: number;
  /** Working weeks per year (holidays excluded). */
  workingWeeks: number;
  /** Software subscription cost per month, pence. */
  toolMonthly: number;
  /** One-off setup cost paid to someone else, pence. */
  setupCost: number;
  /** Your own hours to set it up. */
  setupHours: number;
  /** Your own hours per month to check and maintain it. */
  maintenanceHoursPerMonth: number;
  /** Share of freed time that turns into cash (paid work, avoided overtime or hiring), 0-100. */
  cashConversionPercent: number;
  /** Costs you cancel because of the automation, per month, pence. */
  directSavingsMonthly: number;
}

export const defaults: RoiInput = {
  people: 1,
  hoursPerWeek: 5,
  automationPercent: 60,
  hourlyCost: 3000,
  workingWeeks: 46,
  toolMonthly: 2000,
  setupCost: 0,
  setupHours: 6,
  maintenanceHoursPerMonth: 1,
  cashConversionPercent: 25,
  directSavingsMonthly: 0,
};

type Rule = { min: number; max: number; int?: boolean; label: string };
export const rules: Record<keyof RoiInput, Rule> = {
  people: { min: 1, max: 1000, int: true, label: 'Number of people' },
  hoursPerWeek: { min: 0, max: 80, label: 'Hours per person per week' },
  automationPercent: { min: 0, max: 100, label: 'Time the automation saves' },
  hourlyCost: { min: 0, max: 100_000, label: 'Cost of an hour' },
  workingWeeks: { min: 1, max: 52, int: true, label: 'Working weeks per year' },
  toolMonthly: { min: 0, max: 10_000_000, label: 'Software cost per month' },
  setupCost: { min: 0, max: 100_000_000, label: 'One-off setup cost' },
  setupHours: { min: 0, max: 10_000, label: 'Your setup hours' },
  maintenanceHoursPerMonth: { min: 0, max: 1_000, label: 'Maintenance hours per month' },
  cashConversionPercent: { min: 0, max: 100, label: 'Freed time turned into cash' },
  directSavingsMonthly: { min: 0, max: 10_000_000, label: 'Costs cancelled per month' },
};

/** Money fields are entered in pounds and stored in pence; the limits above are in pence for them. */
export const moneyFields: (keyof RoiInput)[] = ['hourlyCost', 'toolMonthly', 'setupCost', 'directSavingsMonthly'];

export function validate(input: Partial<Record<keyof RoiInput, number>>): { ok: boolean; errors: Partial<Record<keyof RoiInput, string>>; value: RoiInput } {
  const errors: Partial<Record<keyof RoiInput, string>> = {};
  const value = { ...defaults };
  for (const k of Object.keys(rules) as (keyof RoiInput)[]) {
    const r = rules[k];
    const v = input[k];
    const money = moneyFields.includes(k);
    const show = (n: number) => (money ? `£${(n / 100).toLocaleString('en-GB')}` : n.toLocaleString('en-GB'));
    if (v === undefined || v === null || Number.isNaN(v)) errors[k] = `Enter ${r.label.toLowerCase()}.`;
    else if (!Number.isFinite(v)) errors[k] = `${r.label} must be a number.`;
    else if (v < r.min) errors[k] = `${r.label} can't be less than ${show(r.min)}.`;
    else if (v > r.max) errors[k] = `${r.label} can't be more than ${show(r.max)}.`;
    else if (r.int && !Number.isInteger(v)) errors[k] = `${r.label} must be a whole number.`;
    else value[k] = v;
  }
  return { ok: Object.keys(errors).length === 0, errors, value };
}

export interface RoiResult {
  grossHoursYear: number;
  maintenanceHoursYear: number;
  /** Hours freed per year after maintenance. Can be negative if upkeep outweighs savings. */
  netHoursYear: number;
  /** Value of net hours at the hourly cost. Not cash. */
  productivityValueYear: number;
  /** Cash-converted part of productivity value + cancelled costs, per year. */
  cashSavingsYear: number;
  setupTotal: number;
  firstYearCosts: number;
  ongoingYearCosts: number;
  netCashFirstYear: number;
  netCashOngoingYear: number;
  /** Productivity value + cancelled costs − costs. The "time is money" view. */
  netValueFirstYear: number;
  /** Months to recover setup from monthly net cash. null = never at these inputs. 0 = no setup. */
  paybackMonths: number | null;
  /** Net cash in the first year ÷ first-year costs, %. null when there are no costs. */
  cashRoiFirstYearPercent: number | null;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function calculateRoi(i: RoiInput): RoiResult {
  const grossHoursYear = i.people * i.hoursPerWeek * (i.automationPercent / 100) * i.workingWeeks;
  const maintenanceHoursYear = i.maintenanceHoursPerMonth * 12;
  const netHoursYear = grossHoursYear - maintenanceHoursYear;
  const productivityValueYear = Math.round(netHoursYear * i.hourlyCost);
  const direct = i.directSavingsMonthly * 12;
  const convertible = Math.max(0, productivityValueYear);
  const cashSavingsYear = Math.round(convertible * (i.cashConversionPercent / 100)) + direct - (productivityValueYear < 0 ? -productivityValueYear : 0);
  const setupTotal = i.setupCost + Math.round(i.setupHours * i.hourlyCost);
  const toolYear = i.toolMonthly * 12;
  const firstYearCosts = toolYear + setupTotal;
  const ongoingYearCosts = toolYear;
  const netCashFirstYear = cashSavingsYear - firstYearCosts;
  const netCashOngoingYear = cashSavingsYear - ongoingYearCosts;
  const netValueFirstYear = productivityValueYear + direct - firstYearCosts;
  const monthlyNet = cashSavingsYear / 12 - i.toolMonthly;
  const paybackMonths = setupTotal === 0 ? (monthlyNet >= 0 ? 0 : null) : monthlyNet > 0 ? r1(setupTotal / monthlyNet) : null;
  return {
    grossHoursYear: r1(grossHoursYear),
    maintenanceHoursYear: r1(maintenanceHoursYear),
    netHoursYear: r1(netHoursYear),
    productivityValueYear,
    cashSavingsYear,
    setupTotal,
    firstYearCosts,
    ongoingYearCosts,
    netCashFirstYear,
    netCashOngoingYear,
    netValueFirstYear,
    paybackMonths,
    cashRoiFirstYearPercent: firstYearCosts > 0 ? Math.round((netCashFirstYear / firstYearCosts) * 1000) / 10 : null,
  };
}
