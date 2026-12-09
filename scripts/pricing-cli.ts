// Reads [{plan, seats, vat}] JSON on stdin, prints calculate() results. Used by check-spreadsheet.py.
import { calculate } from '../src/lib/pricing.ts';
let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  console.log(JSON.stringify(cases.map((c: any) => calculate(c.plan, c.seats, c.vat))));
});
