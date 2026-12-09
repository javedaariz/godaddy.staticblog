# Template: Alternatives to <product>

Where: `src/content/suggestions/<product>-alternatives.md (type: alternatives)`

## Front matter

```yaml
---
title: "<Product> alternatives for <audience> (<Year>)"
type: alternatives
question: "<What can I use instead of ...?>"
# Other fields as in the comparison template.
status: draft
---
```

## Sections

1. Why people look for alternatives (from sources, not assumptions)
2. Quick answer: alternative by reason (cheaper, simpler, more features)
3. One section per alternative
4. Migration notes: export/import, what transfers and what doesn't
5. FAQs

## Rules for every page

- British English, GBP, and say whether prices include VAT.
- Answer the reader's question in the first 2–3 sentences (`summary`).
- Every price, limit and feature claim has a source link and a checked date. If you could not confirm something, write "not confirmed", never a guess.
- Say plainly whether the page is hands-on tested or research-based. Never describe testing, screenshots or results that did not happen.
- Do not call anything "the best" unless the scoring and evidence on the page support it. Prefer "best for <specific situation>".
- Commission never decides what is included or the order. Affiliate links only through `linkType: affiliate` with an approved programme.
- Start at `status: brief` or `draft`. Only `published` and `needs-update` pages are built.
