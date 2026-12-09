# Template: Single-product review

Where: `src/content/reviews/<product>-review.md`

## Front matter

```yaml
---
title: "<Product> review (<Year>): <angle for UK small businesses>"
description: "<70–160 characters: who it is for, what we checked, evidence level>"
summary: "<2–3 sentence answer: is it a good fit, for whom, and the main caveat>"
product: "<Product name as the provider writes it>"
productId: <catalogue id in src/data/products.ts, if any>
category: accounting   # accounting | invoicing | booking | ai-tools | automation | developer-tools | other
verdict: "<one paragraph>"
bestFor: "<specific situation>"
notFor: "<specific situation>"
pros: ["<pro>"]
cons: ["<con>"]
evidence:
  level: pending       # hands-on | partial | research | pending
  plan: null           # plan reviewed; null = not confirmed
  access: null         # e.g. "Free trial on our own account"
  testedFrom: null
  testedTo: null
  tasks: []            # only list tasks you will actually run; mark done only when done
scores: {}             # keys from the category's criteria in src/data/scoring.ts
pricesChecked: <YYYY-MM-DD>
sources:
  - { title: "<Provider pricing page>", url: "https://..." }
link: https://<official site>
pubDate: <YYYY-MM-DD>
updatedDate: <YYYY-MM-DD>
status: draft
---
```

## Sections

1. What it is and who it's for
2. Pricing (first year and after any offer, VAT basis)
3. What we tested and what happened (or: what this review is based on)
4. Strengths
5. Limitations and deal-breakers
6. Security, data location and export
7. Alternatives to consider (link to comparisons/reviews)
8. Verdict

## Rules for every page

- British English, GBP, and say whether prices include VAT.
- Answer the reader's question in the first 2–3 sentences (`summary`).
- Every price, limit and feature claim has a source link and a checked date. If you could not confirm something, write "not confirmed", never a guess.
- Say plainly whether the page is hands-on tested or research-based. Never describe testing, screenshots or results that did not happen.
- Do not call anything "the best" unless the scoring and evidence on the page support it. Prefer "best for <specific situation>".
- Commission never decides what is included or the order. Affiliate links only through `linkType: affiliate` with an approved programme.
- Start at `status: brief` or `draft`. Only `published` and `needs-update` pages are built.
