# Affiliate onboarding

How SuggestionsBlog joins affiliate programmes, switches links over, and stays within the ASA/CAP rules.
The technical steps for editing `src/data/affiliate.ts` are in [monetisation-setup.md, section 6](monetisation-setup.md#6-affiliate-links); this page is the checklist around them.

**Current position (17 December 2026): no programme has been applied for or approved.** Join pages for Xero, Sage, Clear Books, Square, Zoho, n8n and Make were re-checked on the providers' own sites on 17 Dec 2026 and are all open. ElevenLabs was added; Notion is closed to new affiliates. Every product link on the site is an ordinary link to the official page. Nothing in this repository claims a partnership.

## Rules that never change

- **Rankings come first.** Scores and recommendations are set by the published scoring method. A test stops the ranking code importing the affiliate registry, so commission cannot change an order.
- **Only you apply.** Applications need your identity, tax and bank details and acceptance of legal terms. Claude can prepare the answers but must not submit them.
- **No invented approvals.** A programme is `approved` only once the network dashboard shows it approved and you have read the terms.
- **Nothing private in this repository.** It is public. Commission rates, payout terms, logins and dashboard notes stay in the network dashboards. A test checks.
- **Clear labelling.** Paid links get `rel="sponsored nofollow noopener"`, a visible "Ad" label before the button, and a disclosure at the top of the page before the first link. The build does all of this automatically for an approved programme.

## Programme database

The source of truth is `src/data/affiliate.ts`. This table is a reading copy, ordered by how relevant each programme is to the site's business audience. "Join page" and "network" were checked on the programme's own site when the entry was added; check again before applying.

| Priority | Programme | Network | Status | Used on | Join page |
|---|---|---|---|---|---|
| 1 | Xero | PartnerStack | Not applied | Accounting comparisons, Software Finder | xero.com/uk/affiliate-program |
| 1 | Sage | Impact | Not applied | Accounting comparisons, Software Finder | sage.com/en-gb/support/affiliate-programme |
| 1 | n8n Cloud | PartnerStack | Not applied | Automation guides, ROI calculator links | n8n.io/affiliates |
| 1 | Make | Direct | Not applied | Automation guides, ROI calculator links | help.make.com/affiliate-program |
| 2 | Zoho (Invoice) | Direct | Not applied | Invoicing comparisons | zoho.com/affiliate |
| 2 | Clear Books | Impact | Not applied | Accounting comparisons | clearbooks.co.uk/affiliate-partner-programme |
| 2 | Square | Impact | Not applied | Booking software comparisons | squareup.com/gb/en/affiliate |
| 3 | ElevenLabs | PartnerStack | Not applied | `/ai-tools/elevenlabs/` | elevenlabs.io/affiliate |
| 3 | Amazon UK | Amazon Associates | Not applied | Phone comparisons (hidden button) | affiliate-program.amazon.co.uk |
| 3 | Currys | Awin | Not applied | Phone comparisons | Awin merchant 1599 |
| 3 | Xiaomi UK | Awin | Not applied | Phone comparisons | Awin merchant 23680 |
| 3 | Nothing | Awin | Not applied | Phone comparisons | Awin merchant 48013 |
| 3 | OnePlus UK | Impact | Not applied | Phone comparisons | oneplus.com/uk/affiliate-program |
| – | FreeAgent | None | No publisher programme | Plain links | Customer referral scheme only |
| – | QuickBooks UK | None | No UK publisher programme | Plain links | US business required |
| – | Zapier | None | No public programme | Plain links | – |
| – | Notion | PartnerStack | Not accepting new affiliates (17 Dec 2026) | Plain links | – |
| – | Argos, Motorola UK, Google Store | None found | Plain links | Phone comparisons | – |

### Programmes to research next

The new calculators (AI API cost, cloud hosting, website cost) point readers at categories the registry does not cover yet. Before adding any of these, confirm on the provider's own site that a UK-eligible publisher programme exists, which network runs it, and that website promotion is allowed:

- AI model providers and AI writing or meeting tools listed in the AI tools directory
- Cloud hosting and managed platforms (for the planned cloud hosting estimator)
- Website builders and domain registrars (for the planned website cost estimator)
- Password managers and backup tools (security guides)

Add a researched programme to `src/data/affiliate.ts` with `status: 'not-applied'` and its `joinUrl` and `termsUrl`, and add a row above. Do not add a programme you could not find on the provider's own site.

## Onboarding checklist for one programme

1. **Before applying.** Check the site has the pages the network looks for: About, Contact, Privacy, Cookie policy, Disclosure, and at least a few pages that would genuinely use the link. Read the terms, in particular: allowed channels, brand-bidding rules, cookie length, whether coupon or comparison sites are allowed, and payout thresholds.
2. **Apply** (you). Use the join page above. Describe the site accurately: a UK editorial site for small businesses with comparisons, guides and free calculators. Don't quote visitor numbers you can't evidence.
3. **When approved** (you or Claude). Edit the entry in `src/data/affiliate.ts`: `status: 'approved'`, `lastVerified` (the day you accepted the terms), and `tracking` (a link, a deep link with `{url}`, or a parameter). Add the tracking host to `hosts` if the build asks.
4. **Open a pull request.** The build refuses an approved programme with missing details or terms older than a year. Check the preview: the "Ad" label, the top-of-page disclosure and the tracked link on one comparison card.
5. **After the deploy.** Click one link on the live site and confirm the network dashboard records the click within a day. Clicks also appear in the site's own analytics panel as `affiliate_click` with the product and placement (no personal data).
6. **Every year.** Re-read the terms before `lastVerified` is a year old. The weekly content-health report warns 30 days ahead.

## Click tracking

Outbound clicks are counted without cookies by the analytics Worker (see [visitor-analytics.md](visitor-analytics.md)):

- `outbound_click` for ordinary links to official pages, and `affiliate_click` for paid links, each with `product` and `placement` only.
- The production Pages settings `PUBLIC_ANALYTICS_PROVIDER=self` and `PUBLIC_ANALYTICS_ENDPOINT` were added on 15 December 2026 and take effect from the next deployment.
- Network dashboards remain the record for commission. The site's own count is for comparing placements, and it will always read a little lower because some browsers block beacons.

## Disclosure wording

The site's wording follows the CAP guidance on affiliate marketing: "Ad" is the label beside each paid link, and the page disclosure says plainly that we receive a commission if you buy through a link, and that it does not change our rankings or scores. Do not soften it to "may receive", and do not use "affiliate" on its own as the label.
