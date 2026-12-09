# Template: Best-of / shortlist

Where: `src/content/suggestions/<slug>.md (type: best-of)`

## Front matter

```yaml
---
title: "Best <category> for <audience> (<Year>)"
type: best-of
question: "<What's the best ... for ...?>"
# Other fields as in the comparison template. Use picks labelled "Best for <situation>".
status: draft
---
```

## Sections

1. Quick answer: top picks by situation
2. How we chose (criteria, evidence level, what was excluded and why)
3. One section per product: who it suits, price, pros/cons
4. Comparison table
5. What to avoid
6. FAQs

## Rules for every page

- British English, GBP, and say whether prices include VAT.
- Answer the reader's question in the first 2–3 sentences (`summary`).
- Every price, limit and feature claim has a source link and a checked date. If you could not confirm something, write "not confirmed", never a guess.
- Say plainly whether the page is hands-on tested or research-based. Never describe testing, screenshots or results that did not happen.
- Do not call anything "the best" unless the scoring and evidence on the page support it. Prefer "best for <specific situation>".
- Commission never decides what is included or the order. Affiliate links only through `linkType: affiliate` with an approved programme.
- Start at `status: brief` or `draft`. Only `published` and `needs-update` pages are built.
