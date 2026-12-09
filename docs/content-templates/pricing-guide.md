# Template: Pricing guide

Where: `src/content/posts/<product>-pricing.md (type: pricing-guide)`

## Front matter

```yaml
---
title: "<Product> pricing UK (<Month Year>): plans, VAT and real costs"
category: tech-ai
type: pricing-guide
summary: "<what it really costs a typical UK small business per month and first year>"
sources: [{ title: "<Provider UK pricing page>", url: "https://..." }]
reviewBy: <date ~90 days ahead>
status: draft
---
```

## Sections

1. Price table per plan (ex/inc VAT, monthly vs annual, date checked)
2. Introductory offers and what you pay after
3. Per-user and add-on costs
4. Worked examples (sole trader, 5-person team) — link the cost calculator
5. Hidden costs and limits
6. Is it worth it / cheaper alternatives

## Rules for every page

- British English, GBP, and say whether prices include VAT.
- Answer the reader's question in the first 2–3 sentences (`summary`).
- Every price, limit and feature claim has a source link and a checked date. If you could not confirm something, write "not confirmed", never a guess.
- Say plainly whether the page is hands-on tested or research-based. Never describe testing, screenshots or results that did not happen.
- Do not call anything "the best" unless the scoring and evidence on the page support it. Prefer "best for <specific situation>".
- Commission never decides what is included or the order. Affiliate links only through `linkType: affiliate` with an approved programme.
- Start at `status: brief` or `draft`. Only `published` and `needs-update` pages are built.
