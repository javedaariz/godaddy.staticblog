# Content templates

One template per page type. Copy the front matter, keep the section order unless there's a reason not to, and follow the rules at the bottom of each template. Digital products and services have their own collections: see `src/content/digital-products/` and `src/content/services/` and the schema in `src/content.config.ts`.

| Type | Template | Where it goes |
| --- | --- | --- |
| Single-product review | [review.md](review.md) | `src/content/reviews/<product>-review.md` |
| Head-to-head or multi-product comparison | [comparison.md](comparison.md) | `src/content/suggestions/<question-slug>.md (type: comparison)` |
| Best-of / shortlist | [best-of.md](best-of.md) | `src/content/suggestions/<slug>.md (type: best-of)` |
| Alternatives to <product> | [alternatives.md](alternatives.md) | `src/content/suggestions/<product>-alternatives.md (type: alternatives)` |
| Pricing guide | [pricing-guide.md](pricing-guide.md) | `src/content/posts/<product>-pricing.md (type: pricing-guide)` |
| How-to tutorial | [tutorial.md](tutorial.md) | `src/content/posts/<task>.md (type: tutorial)` |
| Case study | [case-study.md](case-study.md) | `src/content/posts/<slug>.md (type: case-study)` |
| Developer tutorial | [developer-tutorial.md](developer-tutorial.md) | `src/content/posts/<slug>.md (type: developer-tutorial)` |
| Architecture guide | [architecture-guide.md](architecture-guide.md) | `src/content/posts/<slug>.md (type: architecture-guide)` |
| Interactive tool page | [tool-landing.md](tool-landing.md) | `src/pages/tools/<tool>/index.astro + src/lib/<tool>.ts` |

## Editorial lifecycle

`brief` → `draft` → `in-review` → `fact-check` → `published` → `needs-update` → `published` (or `archived`). Only `published` and `needs-update` are built. Preview unpublished pages locally with `SHOW_UNPUBLISHED=1 npm run dev`; they are noindex and carry a red banner, and the SEO check fails a production build that contains one.
