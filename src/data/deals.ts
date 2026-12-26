// Introductory offers listed on /deals/. Re-read the provider's page, then update `confirmed`.
// An offer disappears by itself 30 days after `confirmed`. Listing one never depends on commission.
import type { DealEntry } from '../lib/deals.ts';

export const deals: DealEntry[] = [
  { planId: 'freeagent-sole-trader-monthly', confirmed: '2026-12-25', ends: null },
  { planId: 'freeagent-sole-trader-annual', confirmed: '2026-12-25', ends: null },
  { planId: 'sage-sole-trader', confirmed: '2026-12-26', ends: null },
  // Xero's 90% offer (seen 2026-12-17) did not show on its pricing page on 2026-12-25: re-check before adding.
];
