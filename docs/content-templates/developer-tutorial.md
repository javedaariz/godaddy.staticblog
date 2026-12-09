# Template: Developer tutorial

Where: `src/content/posts/<slug>.md (type: developer-tutorial)`

## Front matter

```yaml
---
title: "<Build/solve X> with <stack>"
type: developer-tutorial
summary: "<what you'll build and the key technique>"
status: draft
---
# Code must be run before publishing. State versions. No secrets in examples; use placeholders.
```

## Sections

1. Prerequisites and versions
2. Architecture sketch
3. Step-by-step code
4. Testing it
5. Security notes
6. Production considerations
7. Full source (link)

## Rules for every page

- British English, GBP, and say whether prices include VAT.
- Answer the reader's question in the first 2–3 sentences (`summary`).
- Every price, limit and feature claim has a source link and a checked date. If you could not confirm something, write "not confirmed", never a guess.
- Say plainly whether the page is hands-on tested or research-based. Never describe testing, screenshots or results that did not happen.
- Do not call anything "the best" unless the scoring and evidence on the page support it. Prefer "best for <specific situation>".
- Commission never decides what is included or the order. Affiliate links only through `linkType: affiliate` with an approved programme.
- Start at `status: brief` or `draft`. Only `published` and `needs-update` pages are built.
