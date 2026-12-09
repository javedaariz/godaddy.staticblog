# Accounting software trial: repeatable test script

We run the same four tasks in every product's free trial, using the same fictional business, invoice and receipt. This keeps the results comparable and repeatable.

## Safety rules

- Use a free trial or the provider's sample or demo company only.
- **Do not** connect a real bank account, email an invoice to anyone, submit anything to HMRC, start a paid plan or enter real customer data.
- Keep invoices in draft or preview. If the product only lets you "send", stop and record that.
- Before saving a screenshot, crop or blur email addresses, account numbers, trial IDs and anything that identifies a real person.

## The fictional business

| Field | Value |
| --- | --- |
| Trading name | Example Studio |
| Owner | Sam Example (fictional) |
| Business type | Sole trader, freelance illustration |
| Address | 1 Example Road, Testtown, TE5 7AA (fictional) |
| VAT | Not VAT-registered |
| Accounting period | 6 April to 5 April |

## The invoice (task 1)

| Field | Value |
| --- | --- |
| Invoice number | EX-0001 |
| Customer | Sample Client Ltd, 2 Demo Lane, Testtown, TE5 7BB (fictional) |
| Invoice date | the test date |
| Due | 30 days |
| Line 1 | Illustration for brochure cover, 1 × £400.00 |
| Line 2 | Two rounds of revisions, 2 × £50.00 |
| Total | £500.00 (no VAT) |

## The receipt (task 2)

`fixtures/sample-receipt.png`: Example Art Supplies Ltd (fictional), 2 November 2026, receipt R-1001, total £50.00. It is clearly marked as a sample.

## Tasks

Record each result in the `testing.runs` section of the article's front matter (`src/content/suggestions/best-accounting-software-for-sole-traders.md`), with the exact plan name and the date.

1. **Create and preview the invoice.** Create EX-0001 exactly as above and open the preview or PDF. Record: done or blocked, the number of steps, anything you had to look up, and whether the plan limits invoices.
2. **Upload or capture the receipt.** Upload `sample-receipt.png` (or photograph it with the mobile app). Record: whether it read the supplier, date and total correctly, and any monthly capture limit.
3. **Export records.** Find the export options for transactions, invoices and reports. Record every format offered (CSV, Excel, PDF, other) and anything that needs a dearer plan.
4. **Find the reports.** Open profit and loss and any tax estimate or MTD quarterly view. Record what's available on the plan tested and what is locked.

## Status values

| Status | Meaning |
| --- | --- |
| `done` | Completed in the trial. Add the outcome and at least one screenshot. |
| `not-started` | Not tried yet. |
| `blocked` | Tried, but the trial or plan stopped us. Say why in `outcome`. |
| `not-available` | The plan doesn't offer this. Cite where that's stated. |

## Screenshots

- Save them to `public/images/tests/<product>/<task>-<yyyy-mm-dd>.png`.
- Give each one `alt` text describing what it shows and a `caption` with the product, plan and date.
- Never edit a screenshot except to crop or blur sensitive details.

## Scoring

Score a criterion only when the evidence for it exists (see the scoring rules in the article). Add the scores to `scoring.scores.<product-id>`. The site shows an overall score only when every criterion has one.

## Outstanding (9 December 2026)

| Product | Trial access | Task 1 | Task 2 | Task 3 | Task 4 |
| --- | --- | --- | --- | --- | --- |
| FreeAgent | Not yet arranged | ☐ | ☐ | ☐ | ☐ |
| Xero | Not yet arranged | ☐ | ☐ | ☐ | ☐ |
| QuickBooks | Not yet arranged | ☐ | ☐ | ☐ | ☐ |
| Clear Books | Not yet arranged | ☐ | ☐ | ☐ | ☐ |

Also outstanding: confirm each product on HMRC's MTD for Income Tax software finder, the QuickBooks Sole Trader price, and Sage's UK pricing.
