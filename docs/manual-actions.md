# Manual actions for the site owner

Things only you can do. Tick them off as they are done.

## Before merging Phase 1

- [ ] **Review every service page** (`src/content/services/*.md`): scope, deliverables, exclusions, timelines and prices are drafts written for you. Change anything you would not commit to. Set `draft: true` on any service you do not want live yet.
- [ ] **Confirm your VAT position.** If you are VAT registered, service prices need to say whether VAT is included.
- [ ] Set `PUBLIC_ENQUIRY_ACTION` (a hosted form endpoint, e.g. Formspree or Tally) **or** `PUBLIC_CONTACT_EMAIL`. Without either, service pages say "Enquiries are not open yet".
- [ ] Update the author bio in `src/data/site.ts` to reflect your real background (architecture, .NET, etc.). Do not add credentials you do not hold.

## Phase 4 switches (see `docs/monetisation-setup.md`)

- [ ] Choose analytics: our own **visitor analytics panel** (free, Cloudflare account needed; visitors, city-level location, event log, CSV export and audit log; setup in `docs/visitor-analytics.md`), Plausible (paid), or Cloudflare Web Analytics (free, page views only), and add its variables.
- [ ] Newsletter: create the list, turn on double opt-in, then set `PUBLIC_NEWSLETTER_ACTION`, `PUBLIC_NEWSLETTER_PROVIDER`, `PUBLIC_NEWSLETTER_DOUBLE_OPT_IN=true`.
- [ ] Optional: `PUBLIC_WAITLIST_ACTION` for template waiting lists.
- [ ] Optional (Phase 7): `PUBLIC_RESULTS_EMAIL_ACTION` for "Email me this result". Set up an autoresponse in the form service that sends the `result_summary` and `result_link` fields to the `email` field, turn on its spam filter, and set it to delete submissions within 90 days (the privacy policy promises this).
- [ ] Turn on the spam filter in your enquiry form service.

## Before taking money (Phase 4)

- [ ] Business identity for terms and privacy notice: trading name, contact address, ICO registration (data protection fee) status.
- [ ] Choose a merchant-of-record checkout provider and create an account.
- [ ] Apply to affiliate programmes (see `docs/monetisation-strategy.md`). When approved, update `src/data/affiliate.ts`.
- [ ] Choose a newsletter provider with double opt-in; set `PUBLIC_NEWSLETTER_ACTION`.
- [ ] Display ads: apply to AdSense and follow `docs/monetisation-setup.md` §7. Do not set `PUBLIC_ADS_CONSENT_READY` before the consent message is published.
- [ ] Read `/advertise/` and decide your sponsor prices (they are not published).
- [ ] Legal review of privacy notice, terms, digital product terms and consulting terms.

## Repository settings

- [ ] Enable Dependabot alerts and security updates (Settings > Code security).
- [ ] Enable secret scanning push protection.
- [ ] **Branch protection on `main`** (Settings > Branches > Add rule, or Rulesets): branch name `main`, tick "Require status checks to pass" and choose **build**, block force pushes and deletions. This would have stopped the TypeScript 7 Dependabot update breaking the deploy. I could not set it from here (the API is blocked for this session). Note: on a private repo, branch protection also needs a paid GitHub plan.
- [ ] Optional: run the **Content health** workflow once by hand (Actions > Content health > Run workflow) to see its report.
- [ ] Optional browser editing (CMS): Sveltia CMS or Decap CMS can edit the Markdown in `src/content/` from a browser. Both need a GitHub sign-in setup; say if you want it.

## Open decisions

D1 backend and D2 hosting are open. D3: you chose private; waiting on the hosting choice so the site doesn't go offline. D4 done. See `docs/decision-log.md`.
