# Template: Head-to-head or multi-product comparison

Where: `src/content/suggestions/<question-slug>.md (type: comparison)`

## Front matter

```yaml
---
title: "<A> vs <B>: <which is better for ...>"
description: "<70–160 characters>"
niche: software
type: comparison
question: "<the reader's question, in their words>"
summary: "<2–3 sentence direct answer with the deciding factor>"
budget: { max: <number>, label: "<e.g. under £30 a month>" }
criteria: ["Price", "<criterion>"]
products: [ ... see existing comparisons for the product fields ... ]
picks: [{ label: "Best for <situation>", product: <id> }]
pubDate: <YYYY-MM-DD>
updatedDate: <YYYY-MM-DD>
pricesChecked: <YYYY-MM-DD>
handsOn: no
evidence: research
status: draft
---
```

## Sections

1. Quick answer
2. Side-by-side table (prices with VAT basis and date)
3. Where each one wins
4. Deal-breakers by situation
5. Cost over 12 months (link the cost calculator)
6. How we compared (link scoring page)
7. FAQs

## Rules for every page

- British English, GBP, and say whether prices include VAT.
- Answer the reader's question in the first 2–3 sentences (`summary`).
- Every price, limit and feature claim has a source link and a checked date. If you could not confirm something, write "not confirmed", never a guess.
- Say plainly whether the page is hands-on tested or research-based. Never describe testing, screenshots or results that did not happen.
- Do not call anything "the best" unless the scoring and evidence on the page support it. Prefer "best for <specific situation>".
- Commission never decides what is included or the order. Affiliate links only through `linkType: affiliate` with an approved programme.
- Start at `status: brief` or `draft`. Only `published` and `needs-update` pages are built.
