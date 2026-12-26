// Direct sponsors: companies that have paid for a labelled advert on this site.
// Add an entry only once the advert is agreed in writing and paid for. While it runs, it replaces
// the Google advert in its placement. Never put the price or contract terms here (public repo).
//
// Example:
//   {
//     id: 'acme-payroll', name: 'Acme Payroll', url: 'https://acme.example/uk',
//     headline: 'Payroll for teams under 10', text: 'Run payroll and file with HMRC in one place.',
//     cta: 'See Acme Payroll', placements: ['article'], starts: '2027-02-01', ends: '2027-02-28',
//   }
// Rules: src/lib/sponsors.ts. A new entry shows from the first deploy on or after its start date.
import type { Sponsor } from '../lib/sponsors.ts';

export const sponsors: Sponsor[] = [];
