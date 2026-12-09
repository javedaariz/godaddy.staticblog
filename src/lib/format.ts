/** Whole-pound GBP, e.g. 1499 -> "£1,499". */
export const gbp = (pounds: number) => '£' + pounds.toLocaleString('en-GB', { maximumFractionDigits: 0 });

/** Service price label from front matter. */
export function servicePrice(p: { amount: number | null; from: boolean }): string {
  if (p.amount === null) return 'Priced on request';
  return (p.from ? 'From ' : '') + gbp(p.amount);
}

export const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
