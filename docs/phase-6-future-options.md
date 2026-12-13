# Phase 6: future options

Status: **plan only. Nothing here is built, and nothing gets built without demand evidence and your separate approval.** Written 10 December 2026.

When this was written the site had no analytics, so no option below is backed by traffic numbers. The "go" thresholds are proposals for you to adjust, not forecasts. Costs are not given where they depend on a provider's current pricing. Check that pricing at the time.

## 1. How an option moves from idea to build

1. **Evidence.** Switch on analytics (`docs/monetisation-setup.md`), then collect the signal listed for the option for at least 8 weeks.
2. **Cheap test first.** Each option has a test that needs no new infrastructure, such as a waiting list, a manual service or a form.
3. **Go/no-go.** I write a one-page summary of the evidence against the threshold. You decide.
4. **Build behind a flag**, in its own PR, with the same rules as Phases 1–5: tests, no fabricated data, unknowns shown as unknown, and commission never touching rankings.

## 2. Options at a glance

| Option | What it is | Needs a backend? | Cheapest test | Proposed go threshold (after 8+ weeks) | Size |
| --- | --- | --- | --- | --- | --- |
| A. Saved and emailed reports | Save a finder or calculator result, get a link or email copy | Email copy: no (form service). Saved links: no if the state lives in the URL | Add "email me this result" through a form service, plus "copy link" | 5%+ of finder or calculator completions use it | S |
| B. PDF export | Download a finder or calculator result as a PDF | No (browser print stylesheet) | Print stylesheet and a "Print / save as PDF" button | Used by 3%+ of completions | S |
| C. More developer tools | For example a cloud cost estimator or a migration effort estimator | No (browser-only, like the existing calculators) | Publish the methodology page and waiting list first | 100+ waiting-list sign-ups, or 2+ consulting enquiries that mention it | M each |
| D. AI-assisted recommendations | Plain-English questions answered from our own catalogue and comparisons | **Yes** (server-side AI call; API key cannot be in a static site) | "Ask for a suggestion" already exists. Answer by hand and track volume and question types | 20+ questions a week for 4 weeks, most answerable from our data | L |
| E. Customer accounts | Sign in to keep saved reports, purchases and preferences | **Yes** (auth, database, deletion and export) | None needed until A shows people return to saved results | A's links reopened by the same people repeatedly, plus a paid product that needs it | L |
| F. Premium subscription | Paid tier, for example price-change alerts, full comparison data or templates library | **Yes** for gated content, or a merchant-of-record membership | Price-alert waiting list with a stated price | 200+ sign-ups at a stated price, and 3%+ of the newsletter list clicking through to the offer | L |
| G. Private AI products | Packaged private AI setups for small firms | Depends on product | Sell the £499 Private AI assessment first (already on the site) | 3+ paid assessments with the same ask | M–L |
| H. Migration products | .NET migration toolkits or fixed-price packages | No for templates; yes for any hosted tool | Legacy migration checklist (planned template) and the £499 assessment | 3+ paid assessments, or 50+ sales of the checklist | M |

S = days, M = 1–2 weeks, L = several weeks plus ongoing running costs.

## 3. Options in detail

### A. Saved and emailed reports

**Status: built in Phase 7** (copy link, optional email). Measure with the `result_shared` event.

- **Already possible:** the Software Finder keeps its state in the URL, so a result can be shared. The ROI calculator deliberately does not, for privacy (D16).
- **Build:**
  - Add a "Copy link to this result" button to the finder and cost calculator.
  - Add "Email me this result", which posts to a form service with an autoresponse. Only the result summary is sent, never what someone typed into the ROI calculator unless they choose to send it.
- **Privacy:** the email address goes to the form service only. The privacy policy names it.
- **Risk:** low.

### B. PDF export

**Status: built in Phase 7** (print stylesheet and button).

- **Build:** a print stylesheet for results pages and a button that opens the browser's print dialog. No server and no PDF library. This works under the current CSP.
- **Risk:** low.

### C. More developer tools

- **Candidates, ordered by fit with services:**
  1. Cloud cost estimator. It feeds the cloud cost optimisation service.
  2. Legacy migration effort estimator. It feeds the £499 assessment.
  3. AI coding assistant cost calculator, priced per seat.
- **Rules (same as the existing tools):** methodology on the page, validated inputs, tests, and dated and sourced prices. No tax calculations without verification.
- **Risk:** keeping prices current. The freshness report covers this once a tool's prices are added to the data files.

### D. AI-assisted recommendations

- **Why it needs a backend:** an AI provider's API key would be visible in a static site. This needs Option B: a small server function, for example Cloudflare Workers, that holds the key as a secret.
- **Design:**
  - The model answers only from our catalogue, plans and comparisons, retrieved at request time, and cites them.
  - It says "we don't have data on that" rather than guessing.
  - Rankings still come from the deterministic finder, never from the model.
  - No commission data is in the context.
- **Safeguards:**
  - Rate limiting and abuse protection.
  - No storage of questions by default.
  - Clear labelling that answers are AI-generated.
  - A visible link to the underlying comparison.
  - The brief's rule "do not send confidential business inputs to external AI services" means a warning not to paste confidential details, and a filter like the enquiry form's credential check.
- **Running cost:** per-question AI usage plus hosting. Estimate from the provider's current pricing at go time.
- **Risks:**
  - Confident wrong answers, which matter more on a trust-led site.
  - Cost spikes.
  - Data protection: it needs a DPIA-style review before launch.

### E. Customer accounts

- **Only if** A and F show people want to come back to saved work, or a paid product needs sign-in.
- **Design (Option B):**
  - A managed auth provider or passwordless email links.
  - A small database, for example Cloudflare D1.
  - Self-service data export and deletion.
  - No passwords stored by us.
- **Obligations:** a UK GDPR privacy notice update, a retention policy, subject access handling and breach procedures. ICO registration status should be confirmed (it is already listed in `manual-actions.md`).
- **Risk:** the largest new security surface of any option. A security review is required before launch.

### F. Premium subscription

- **Prefer a merchant-of-record membership** (the same providers as templates) over building billing. It handles VAT, invoices, cancellations and card data.
- **Possible tiers:**
  - Price-change alerts for chosen products. This builds on price history and the freshness report.
  - A full comparison data download.
  - All templates.
- **Rules:**
  - Free content stays free and complete. Premium adds convenience, not hidden recommendations.
  - Rankings and scores are identical for everyone.
- **Risk:** low conversion at low traffic. Do not build until the waiting-list test passes.

### G. Private AI products and H. Migration products

- **Start as services already on the site:** the £499 Private AI assessment and the £499 Legacy migration assessment.
- **Productise only after the same need repeats.** Repeated assessments show which parts can be templated, for example a "Private AI starter pack" or a "Migration readiness kit".
- **Never list a product until it exists** (the existing D10 rule).

## 4. Option B in brief (if D, E or F go ahead)

- **What it is:** Cloudflare Pages for the static site, Cloudflare Workers/Functions for the few server endpoints, and D1 (SQLite) for accounts or saved reports.
- **Prerequisite:** D2, moving hosting to Cloudflare Pages. This also unlocks security headers and the private-repo option.
- **Secrets:** they live in Cloudflare's encrypted environment variables, never in Git.
- **Everything else stays static.** Tools keep running in the browser. Only the features that need a server get one.
- **Cost:** check Cloudflare's current free and paid limits at go time.

## 5. What I recommend doing next

1. **Switch on analytics** (the decision card is still open). Every threshold above depends on it.
2. **Build A and B now if you want them.** They are small, need no backend, and their usage is itself the evidence for E and F. This would be a normal small PR, not a Phase 6 build.
3. **Run the cheap tests for C, F and H in parallel.** These are waiting lists and methodology pages. The waiting-list form already exists from Phase 4.
4. **Revisit this page** when there are 8 weeks of data.
