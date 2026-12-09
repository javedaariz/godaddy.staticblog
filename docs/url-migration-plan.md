# URL migration plan

Status: Phase 0 proposal. No URLs have been changed.

Principles:

- Keep every URL that currently works. Changing a URL needs a genuinely relevant replacement.
- Prefer re-labelling a hub over moving it. `/software/` keeps its URL and becomes "Business Software".
- Never redirect unrelated pages to the homepage.
- Without Search Console or backlink data, traffic and link value per URL are **unknown**. Classifications below are editorial, and "Retain" is the default whenever in doubt. Re-check with Search Console data once access is available.
- Redirects are defined once in `src/data/redirects.mjs`; real 301s need Cloudflare Pages (or similar). On GitHub Pages they stay meta-refresh pages.

Classifications: **Retain**, **Improve**, **Consolidate**, **Archive** (keep live, noindex or remove from nav), **Redirect**, **Manual review**.

## 1. Proposed new top-level sections

| Section | URL | Source |
| --- | --- | --- |
| AI Tools | `/ai-tools/` | New hub. Existing `tech-ai` posts surface here (URLs unchanged) |
| Business Software | `/software/` | Existing niche hub, relabelled |
| Automation | `/automation/` | New hub |
| Comparisons | `/comparisons/` | New index of all comparison pages (cars and mobiles included) |
| Free Tools | `/tools/` | Existing |
| Developer Hub | `/developers/` | New hub |
| Templates | `/templates/` | New storefront (no product shows as available until it exists) |
| Services | `/services/` | New consulting pages |
| Authors | `/authors/<slug>/` | New |
| Editorial | `/editorial-policy/`, `/editorial-policy/scoring/`, `/disclosure/` | Existing + new |

New hubs stay `noindex` and out of the sitemap until they hold real content (the existing `emptyHub` mechanism already does this).

## 2. Inventory of current public URLs

### Core pages

| URL | Class | Action |
| --- | --- | --- |
| `/` | Improve | Phase 1 homepage redesign |
| `/find/` | Improve | Becomes the Software Finder; keep URL and all existing query parameters working |
| `/tools/` | Improve | Lead with business tools; legacy calculators in a secondary list |
| `/tools/software-cost-calculator/` | Retain | Keep URL; extend per-user and post-promo output |
| `/ask/` | Retain | Keep; also linked from Services as a free option |
| `/about/` | Improve | Add editorial trust section; link to author page |
| `/contact/` | Improve | Point commercial enquiries to `/services/` |
| `/privacy/`, `/terms/` | Improve | Rewrite to match actual functionality (see security doc) |
| `/editorial-policy/`, `/editorial-policy/software-tests/` | Improve | Add scoring methodology and affiliate independence statement |
| `/sitemap/`, `/blog/`, `/rss.xml`, `/404.html` | Retain | `/blog/` relabelled "All guides" |

### Hubs

| URL | Class | Action |
| --- | --- | --- |
| `/software/` | Improve | Business Software hub, keep URL |
| `/cars/`, `/mobiles/` | Retain (de-emphasised) | Off main nav, listed under Comparisons |
| `/freelancer-finance/` | Retain | Linked from Business Software (accounting/MTD) |
| `/money/` | Archive (from nav) | Keep live and indexed; footer link only |
| `/tech-ai/` | Consolidate | Content surfaces in `/ai-tools/`. Redirect `/tech-ai/` → `/ai-tools/` only once `/ai-tools/` is populated; article URLs unchanged |
| `/health/`, `/learn/` | Archive (from nav) | Keep live; footer link only |
| `/remote-work/` | Retain as is | Empty and already noindexed |

### Comparisons

| URL | Class | Action |
| --- | --- | --- |
| `/software/best-accounting-software-for-sole-traders/` | Improve | Flagship. Complete hands-on trial; add affiliate links only once programmes approve |
| `/cars/best-cheap-new-cars-under-20000/` | Retain | Re-check prices quarterly |
| `/mobiles/best-phones-under-500/` | Retain | Re-check prices quarterly |

### Guides

| URL | Class | Action |
| --- | --- | --- |
| `/freelancer-finance/making-tax-digital-2027-are-you-in/` | Improve | Strong fit; link to accounting comparison and finder |
| `/freelancer-finance/mtd-quarterly-deadlines-2027-28/` | Improve | As above |
| `/freelancer-finance/financial-planning-for-uk-freelancers/` | Retain | Link to contractor tools when built |
| `/freelancer-finance/digital-vs-physical-products/` | Manual review | Weak fit with new focus |
| `/freelancer-finance/how-online-stores-build-customer-trust/` | Manual review | Weak fit |
| `/tech-ai/how-ai-is-changing-work/` | Improve | Refresh, link to AI tools hub |
| `/tech-ai/productivity-tools-for-professionals/` | Improve | Candidate to consolidate into "Best Software Stack for a One-Person Business" when that is published, then 301 |
| `/money/10-practical-ways-to-save-money/` | Retain | |
| `/money/cash-isa-limit-stays-20000/` | Retain | Time-sensitive: re-check after each Budget |
| `/money/tax-on-savings-interest-april-2027/` | Retain | Time-sensitive |
| `/health/daily-habits-for-sustainable-health/` | Archive (from nav) | Keep live |
| `/health/nutrition-tips-for-busy-professionals/` | Archive (from nav) | Keep live |
| `/learn/online-learning-platforms/` | Manual review | Could become a developer-learning guide |
| `/learn/staying-motivated-in-self-paced-learning/` | Archive (from nav) | Keep live |

### Legacy files in `public/`

| URL | Class | Action |
| --- | --- | --- |
| `/loan_emi_calculator.html`, `/tip_calculator.html`, `/date_difference_calculator.html`, `/age_calculator.html`, `/time_zone_converter.html`, `/unit_converter.html`, `/calculator.html`, `/calculator_scientific.html` | Retain | Off main focus; listed under "Other calculators" |
| `/bmi_calculator.html` | Archive | Unrelated to new focus; keep live, remove from tools list |
| `/currency_converter.html` | Manual review | Calls two third-party rate APIs from the browser; disclose or retire |
| `/tourist-spots-explorer/*`, `/CheapestCoastalTowns.html` | Manual review | Unrelated; calls third-party APIs. Candidate to noindex |

### Existing redirects (38) — retain

All entries in `src/data/redirects.mjs` (`/blog-postN.html`, `/blog-post-N.html`, old hub `.html` pages, `/topics/*.html`) stay. Two will be repointed when the destination changes:

- `/tech.html` and `/topics/technology-tools.html` → `/ai-tools/` (after `/tech-ai/` consolidates), to avoid chains.

### Repository files not deployed

The 41 root-level `.html` files, `topics/`, `Knowledge_Hub_Website/`, the root `tourist-spots-explorer/`, `assets/`, root `robots.txt` and `sitemap.xml` are leftovers from the pre-Astro site. They are not built or served (their URLs are handled by redirects). **Proposed:** move to an `archive/legacy-site/` folder or delete in a separate, clearly labelled PR. This needs your approval because it removes files.

## 3. Redirect tests to add (Phase 1)

- Every key in `redirects.mjs` produces a redirect page in `dist/` and a line in `_redirects`.
- No redirect target is itself a redirect source (no chains).
- No redirect points to `/` except `/index.html`.
- Every target exists in `dist/`.
