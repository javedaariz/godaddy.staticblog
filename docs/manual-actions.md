# Manual actions for the site owner

Things only you can do. Tick them off as they are done.

## Before merging Phase 1

- [ ] **Review every service page** (`src/content/services/*.md`): scope, deliverables, exclusions, timelines and prices are drafts written for you. Change anything you would not commit to. Set `draft: true` on any service you do not want live yet.
- [ ] **Confirm your VAT position.** If you are VAT registered, service prices need to say whether VAT is included.
- [ ] Set `PUBLIC_ENQUIRY_ACTION` (a hosted form endpoint, e.g. Formspree or Tally) **or** `PUBLIC_CONTACT_EMAIL`. Without either, service pages say "Enquiries are not open yet".
- [ ] Update the author bio in `src/data/site.ts` to reflect your real background (architecture, .NET, etc.). Do not add credentials you do not hold.

## Before taking money (Phase 4)

- [ ] Business identity for terms and privacy notice: trading name, contact address, ICO registration (data protection fee) status.
- [ ] Choose a merchant-of-record checkout provider and create an account.
- [ ] Apply to affiliate programmes (see `docs/monetisation-strategy.md`). When approved, update `src/data/affiliate.ts`.
- [ ] Choose a newsletter provider with double opt-in; set `PUBLIC_NEWSLETTER_ACTION`.
- [ ] Legal review of privacy notice, terms, digital product terms and consulting terms.

## Repository settings

- [ ] Enable Dependabot alerts and security updates (Settings > Code security).
- [ ] Enable secret scanning push protection.
- [ ] Branch protection on `main`: require the "Check" workflow and your review before merge.

## Open decisions

D1 backend, D2 hosting, D3 repo visibility, D4 legacy files: see `docs/decision-log.md`.
