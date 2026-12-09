# Design system: Modern Indigo Marketplace (Design A)

Chosen by the owner on 2026-12-09 from the three prototypes in `docs/design-prototypes.md`. This document records the tokens, components, decisions and checks for the site-wide rollout.

## 1. Tokens (`src/styles/global.css`)

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--primary` | #6355E7 | #6355E7 | Buttons, links on cards, focus |
| `--secondary` | #8B5CF6 | #8B5CF6 | Gradient end |
| `--success` | #10B981 | #10B981 | Confirmed facts, live dot |
| `--bg` | #F8F9FC | #10111B | Page |
| `--heading` | #191831 | #F1F0FF | Headings |
| `--muted` | #5D5B7A | #A6A4C2 | Secondary text (≥4.5:1 on both backgrounds) |
| `--accent` | #5B4BDB | #A9A3FF | Inline links |
| `--font-head` | Space Grotesk Variable | | Headings, buttons |
| `--font-body` | Inter Variable | | Body |

Radius, shadow, spacing, motion and `--prose` (42rem) tokens sit in the same header. Motion tokens fall to 0 under `prefers-reduced-motion`. Every niche keeps its own hue through `--h`; software now uses 248 to match the indigo brand.

Theme: `html[data-theme]` is set before paint by an inline script (saved choice in `localStorage['sb-theme']`, otherwise the system preference). The toggle sits in the header. All former `@media (prefers-color-scheme: dark)` rules were converted to `html[data-theme='dark']` rules, so the toggle and the system setting agree.

## 2. Component inventory

| Component | File | Notes |
| --- | --- | --- |
| Header, mega menu, mobile drawer, search dialog | `src/components/Header.astro`, `src/styles/shell.css` | Mega menu uses `aria-expanded`, closes on Escape and outside click. Drawer and search use native `<dialog>` (focus trap, Escape). |
| Global search | `src/scripts/site.ts`, `src/pages/search-index.json.ts` | Combobox with `aria-activedescendant`; index lazy-loaded on first open; loading skeleton, empty and error states; Ctrl/Cmd K and `/` shortcuts. Only published pages are indexed. |
| Footer | `src/components/Footer.astro` | |
| Logo, Icon | `src/components/Logo.astro`, `src/components/Icon.astro` | 30 Lucide icons inlined (ISC licence), no icon font. |
| Homepage finder | `src/components/HomeFinder.astro` | Submits to `/find/`; works without JS. |
| Homepage | `src/pages/index.astro`, `src/styles/home.css` | Hero, search, category shortcuts, bento, finder, featured comparisons with filter chips, software catalogue, AI directory, free tools, latest guides, products, services, how we work. Newsletter renders only when `site.newsletterAction` is set. |
| Software directory | `src/pages/discover/index.astro`, `src/styles/discover.css` | All plans server-rendered; search, category chips, sort, grid/list, filters (price, free, confirmed only, business type, confirmed features), mobile filter drawer, empty state, compare tray (max 4) handing off to the cost calculator. |
| Comparison table tools | `src/components/suggest/CompareTable.astro`, `initCompare()` | Highlight differences, remove a product (at least 2 stay), reset, live status message. Tools hidden until JS runs. |
| Article layout | `src/layouts/Post.astro` | Reading progress bar, sticky TOC with current-section highlight, 42rem measure. |
| Shared data | `src/lib/home-data.ts` | Used by the homepage and the prototypes. |

## 3. Decisions

- **No fabricated social proof.** The homepage counts (plans, comparisons, last price check) come from the content collections at build time. There are no ratings, testimonials or user counts because none exist yet.
- **Rankings stay organic.** The directory sorts by price, name or "most confirmed facts". Affiliate status is never a sort key.
- **No dark patterns.** No countdowns, scarcity badges, exit pop-ups or pre-ticked boxes. The newsletter is an inline section, hidden until a real provider is configured.
- **Static first.** Every page works without JavaScript. JS only adds search, filtering, theme switching and table tools.
- **No new paid or runtime dependencies.** The only additions are two OFL font packages (added in the prototype PR). Search uses a small JSON index instead of a library.
- **Directory compare goes to the cost calculator** (`?plans=a,b`, preset plans only, max 4) rather than a new comparison engine, so every number shown still comes from a dated source.
- **`/discover/` is a new URL.** Existing URLs are unchanged, so no redirects are needed.

## 4. Accessibility report

- axe-core: 0 violations on 20 pages × light and dark × 1440px and 390px. Two issues found during the run were fixed (duplicate landmark name on comparison tables, heading order on `/blog/`).
- Keyboard: skip link, visible focus ring, mega menu, drawer, search and filters all usable by keyboard; Escape closes overlays and returns focus.
- Contrast checked for text tokens in both themes (white on the gradient button is 5.3:1).
- `prefers-reduced-motion` disables hover lifts, spotlight, smooth scroll and transitions.

## 5. Performance report (Lighthouse, mobile, local build)

| Page | Perf | A11y | BP | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 99 | 100 | 100 | 100 | 0.9 s | 0 |
| `/discover/` | 100 | 100 | 100 | 100 | | |
| Comparison page | 100 | 100 | 100 | 100 | | |
| Article | 100 | 100 | 100 | 100 | | 0.028 |

A local server has no network latency, so production figures will be a little lower.

## 6. Responsive checks

No horizontal overflow at 360, 390, 768, 1024, 1440 and 1920px on 11 representative pages. Screenshots are in `suggestions-redesign/site-a/` in the project files.

## 7. Regression results

| Check | Before | After |
| --- | --- | --- |
| `npm test` | 87 pass | 87 pass |
| `astro check` | 0 errors | 0 errors |
| Broken internal links | 0 | 0 |
| SEO check | 55 indexable, 13 noindex, 0 problems | 56 indexable (adds `/discover/`), 13 noindex, 0 problems |

No content files were changed or removed.

## 8. Known limitations

- No real photography yet; article cards use gradient-and-icon covers.
- Search indexes titles, descriptions, questions and product names, not full article text. Pagefind (MIT, static) is the upgrade path if needed.
- The directory lists the 14 plans that have dated UK prices. More categories appear as their data is added.
- Prototype routes and the Fraunces font stay until this PR merges; they can be removed afterwards.

## 9. Preview, deploy and rollback

Preview: `npm run build && npx astro preview`, then open `/`, `/discover/`, a comparison and an article. `npm run dev` also serves `/preview/` for the prototypes.

Deploy: merging this PR to `main` runs the existing GitHub Pages workflow. Nothing deploys automatically from this branch.

Rollback: `git revert -m 1 <merge-sha>` on `main` and push; Pages redeploys the previous output.
