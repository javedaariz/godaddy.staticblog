# Template: Architecture guide

Where: `src/content/posts/<slug>.md (type: architecture-guide)`

## Front matter

```yaml
---
title: "<Pattern/decision>: when to use it and trade-offs"
type: architecture-guide
summary: "<when it fits, when it doesn't>"
status: draft
---
```

## Sections

1. Problem and context
2. Options (with diagrams in text or SVG)
3. Trade-offs table (cost, complexity, team skills, risk)
4. Decision checklist
5. Migration path
6. Further reading

## Rules for every page

- British English, GBP, and say whether prices include VAT.
- Answer the reader's question in the first 2–3 sentences (`summary`).
- Every price, limit and feature claim has a source link and a checked date. If you could not confirm something, write "not confirmed", never a guess.
- Say plainly whether the page is hands-on tested or research-based. Never describe testing, screenshots or results that did not happen.
- Do not call anything "the best" unless the scoring and evidence on the page support it. Prefer "best for <specific situation>".
- Commission never decides what is included or the order. Affiliate links only through `linkType: affiliate` with an approved programme.
- Start at `status: brief` or `draft`. Only `published` and `needs-update` pages are built.
