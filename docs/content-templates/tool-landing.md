# Template: Interactive tool page

Where: `src/pages/tools/<tool>/index.astro + src/lib/<tool>.ts`

## Front matter

```text
Logic lives in a pure function in src/lib with tests in tests/<tool>.test.ts.
The page must include: inputs with validation messages, results, a "How this is calculated" methodology section,
assumptions and limits, and related links. Handle zero, negative, missing and extreme values.
Inputs that may be sensitive (salaries, revenue) are never written to the URL.
Never publish tax calculations that have not been verified against HMRC sources.
```

## Sections

1. Inputs
2. Results
3. How this is calculated
4. Assumptions and limits
5. Related guides and comparisons

## Rules for every page

- British English, GBP, and say whether prices include VAT.
- Answer the reader's question in the first 2–3 sentences (`summary`).
- Every price, limit and feature claim has a source link and a checked date. If you could not confirm something, write "not confirmed", never a guess.
- Say plainly whether the page is hands-on tested or research-based. Never describe testing, screenshots or results that did not happen.
- Do not call anything "the best" unless the scoring and evidence on the page support it. Prefer "best for <specific situation>".
- Commission never decides what is included or the order. Affiliate links only through `linkType: affiliate` with an approved programme.
- Start at `status: brief` or `draft`. Only `published` and `needs-update` pages are built.
