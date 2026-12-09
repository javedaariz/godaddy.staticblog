# Homepage design prototypes (redesign step 1)

Status: **awaiting design selection**. Nothing in this change alters the live site's pages.

## 1. Audit of the existing site (9 Dec 2026)

| Area | Finding |
| --- | --- |
| Framework | Astro 7 static site, GitHub Pages, `trailingSlash: 'always'`, directory build. No backend, APIs, database or authentication. Forms post to third-party endpoints set by `PUBLIC_*` env vars. |
| CSS | One global stylesheet (`src/styles/global.css`, ~600 lines) with CSS custom properties: navy/teal palette, light/dark via `prefers-color-scheme` only (no toggle). Inter Variable via Fontsource. |
| Layout | `Base.astro` (SEO head, JSON-LD, canonical, noindex flag), `Post.astro`, `Suggestion.astro`. Header uses `<details>` for mobile menu; no mega menu, no global search. |
| Content | Collections: posts (14), suggestions (3: software, cars, mobiles), services (8), digital products (8, all `proposed`), reviews (0). Editorial lifecycle hides drafts via `live()`. |
| Data | Product catalogue (7 products), 14 software plans with dated sources, pricing engine, finder scoring, ROI maths. Affiliate data kept separate from ranking. |
| Pages | Homepage, 8 section hubs, Software Finder `/find/`, comparisons, two calculators, templates, services, authors, policies, sitemap, RSS. |
| SEO | Canonicals, OG tags, JSON-LD, sitemap filtered to indexable pages, post-build link and SEO checks. |
| Tests | `npm test` 87 passing; `astro check` 0 errors; build checks 0 broken links, 0 SEO problems. |

## 2. How the prototypes are served (and kept out of production)

- Files live in `src/prototypes/`, outside `src/pages/`, so Astro does not route them by default.
- `astro.config.mjs` adds a tiny `design-previews` integration that injects `/preview/`, `/preview/design-a/`, `/preview/design-b/` and `/preview/design-c/` **only** in `astro dev` or when `PREVIEW_DESIGNS=1` is set for a build. CI and the deploy workflow do not set it.
- Each prototype has `<meta name="robots" content="noindex, nofollow">`, the sitemap filter also excludes `/preview/`, and `robots.txt` now disallows `/preview/` as a belt-and-braces measure.
- Verified: a normal `npm run build` produces no `dist/preview/` folder and no `/preview/` URL in the sitemap.

### Local preview

```bash
npm ci
npm run dev                      # open http://localhost:4321/preview/
# or, closer to production:
PREVIEW_DESIGNS=1 npm run build && npm run preview
```

## 3. The three concepts

All three use the same genuine content (the live comparisons, plans, guides, services and templates), the same markup shell and the same behaviour. Only tokens and section layout differ, so the choice is purely visual.

| | A · Modern Indigo Marketplace | B · Futuristic AI Platform | C · Premium Technology Editorial |
| --- | --- | --- | --- |
| Default theme | Light (dark available) | Dark (light available) | Light (dark available) |
| Type | Space Grotesk + Inter | Space Grotesk + Inter | Fraunces (serif) + Inter |
| Signature | Centred search-first hero, bento grid, category tiles, product catalogue cards | Aurora gradient hero with a live comparison "console", spotlight hover cards, coverage dashboard | Masthead dateline, cover story, numbered section index, magazine comparison layout, sidebar desks |
| Best for | Marketplace and discovery growth | AI-tool positioning, strong brand | Long-form trust, readability, SEO-led growth |

Homepage sections in every concept: sticky nav, wordmark, theme toggle, global search (Ctrl/Cmd K or `/`), hero with the requested headline and CTAs, search-first discovery, category shortcuts, bento/feature grid, Software Finder (submits to the existing `/find/` with the same parameters), featured comparisons, AI tools directory, calculators, latest articles, digital products, consulting services, newsletter, footer.

Honesty rules applied: no ratings, reviews, visitor counts or popularity figures. Numbers shown are coverage facts computed from the data (for example "14 UK plans", "10 of 14 fully priced"). Templates not yet on sale are labelled "In preparation". AI topics not yet written are labelled "Being researched". The newsletter form stays inert until `PUBLIC_NEWSLETTER_ACTION` is set, as on the live site.

## 4. Design system (tokens)

Defined as CSS custom properties: structural tokens in `src/prototypes/parts/base.css`, colour and type tokens per design on `html[data-design][data-theme]`.

- **Colour (A, as specified):** primary `#6355E7`, secondary `#8B5CF6`, accent `#10B981`, dark background `#10111B`, light background `#F8F9FC`, light text `#191831`. Semantic tokens: `--bg --surface --surface-2 --line --line-strong --text --heading --muted --link --ring --primary-fill --on-primary --primary-soft --primary-text --ok-* --warn-*`.
- **Typography:** `--font-head`, `--font-body`, `--head-tracking`, `--head-weight`; fluid `clamp()` sizes for h1 and h2.
- **Spacing:** `--s-1` to `--s-9` (4px base).
- **Radius:** `--radius --radius-lg --radius-xl --radius-btn --radius-logo`.
- **Shadows:** `--shadow --shadow-hover --shadow-lg --shadow-btn --shadow-btn-hover`.
- **Breakpoints:** 420, 640, 768, 900/960, 1024, 1200px (documented in base.css; CSS variables cannot be used in media queries).
- **Motion:** `--dur-fast 120ms`, `--dur 200ms`, `--dur-slow 400ms`, `--ease`; everything is cut to near zero under `prefers-reduced-motion`.
- **States:** hover elevation, `:focus-visible` ring token, `aria-pressed` chips, `aria-expanded` menus, `[aria-selected]` search options, skeleton shimmer class.
- **Themes:** `data-theme` on `<html>`, set before first paint from localStorage or the system preference, toggled with a smooth transition.

Contrast checks (WCAG AA 4.5:1 for body text), sample: A text `#191831` on `#F8F9FC` 16.4:1; A muted `#5D5B7A` 6.2:1; white on `#6355E7` 5.3:1; A dark muted `#9B9AB5` on `#10111B` 6.9:1; B muted `#8C93B8` on `#0D1224` 6.2:1; B link `#7DA2FF` 7.5:1; C muted `#6B665C` on `#FAF8F4` 5.4:1; C accent `#B42318` 6.2:1.

## 5. Reusable component inventory (prototype stage)

| Component | File | Notes |
| --- | --- | --- |
| Layout shell: header, mega menu, theme toggle, search dialog, mobile drawer, footer | `src/prototypes/parts/ProtoLayout.astro` | Native `<dialog>` for modal focus handling |
| Client behaviour | `src/prototypes/parts/proto-client.ts` | ~3 KB, no dependencies |
| Icons | `src/prototypes/parts/Icon.astro` | 30 Lucide icons inlined (ISC licence) |
| Software Finder form | `src/prototypes/parts/FinderForm.astro` | Range slider with live output, segmented job picker |
| Newsletter | `src/prototypes/parts/NewsletterBlock.astro` | Same privacy behaviour as the live component |
| Genuine data loader | `src/prototypes/home-data.ts` | Reads the same collections and data files as the live homepage |
| Cards, chips, bento, loading skeleton, buttons | `src/prototypes/parts/base.css` | Token-driven |

The remaining components in the brief (product discovery page, comparison table up to four products, article layout with progress bar and table of contents, breadcrumbs, author profile, review evidence, error and empty states) are planned for step 2, after a design is chosen, so they are built once in the chosen style.

## 6. Accessibility report (axe-core 4, WCAG 2.0/2.1/2.2 A and AA plus best practice)

| Page | Light | Dark |
| --- | --- | --- |
| Design A | 0 violations | 0 violations |
| Design B | 0 violations | 0 violations |
| Design C | 0 violations | 0 violations |

Also: skip link, one `h1`, labelled landmarks, keyboard-operable mega menu (Escape closes, focus leaving closes), search as a combobox with arrow-key navigation, 44px minimum touch targets on mobile header, visible focus rings.

## 7. Performance report (Lighthouse, mobile emulation, local static preview)

| Design | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A | 99 | 100 | 100 | 63* | 0.9 s | 0 | 140 ms |
| B | 100 | 100 | 100 | 63* | 0.9 s | 0 | 0 ms |
| C | 98 | 100 | 100 | 63* | 0.9 s | 0.087 | 50 ms |

\*SEO fails only "Page is blocked from indexing", which is intentional for prototypes. A local server has no network latency, so expect production figures to be somewhat lower. Design C's CLS comes from the serif web font swapping in; a metric-matched fallback font would remove it.

## 8. Responsive checks

No horizontal page overflow at 360, 390, 768, 1024, 1440 or 1920px for any design (measured `scrollWidth - innerWidth = 0`). Screenshots: `suggestions-redesign/prototypes/` in the project files (desktop, tablet and mobile, viewport and full page, alternate theme, plus mega menu, search and mobile drawer states).

## 9. Regression results

| Check | Before | After |
| --- | --- | --- |
| `npm test` | 87 pass | 87 pass |
| `astro check` | 0 errors | 0 errors |
| Production build | 68 pages | 68 pages, no `/preview/` |
| Broken internal links | 0 | 0 |
| SEO check | 55 indexable, 13 noindex, 0 problems | unchanged |

## 10. Files changed

- `astro.config.mjs`: `design-previews` integration; sitemap filter excludes `/preview/`.
- `src/pages/robots.txt.ts`: `Disallow: /preview/`.
- `package.json`, `package-lock.json`: `@fontsource-variable/space-grotesk` and `@fontsource-variable/fraunces` (both OFL-1.1, free). TypeScript stays pinned to 6.x.
- New: `src/prototypes/**`, `docs/design-prototypes.md`.

## 11. Known limitations

- No real article photography exists yet. Design C (and the article cards in A) use generated gradient-and-icon covers; licensed or commissioned images would lift C considerably.
- Search covers the homepage's own index (comparisons, guides, tools, services, sections). A full-site index (for example Pagefind, MIT licence, static) is proposed for step 2.
- Only one Software Finder entry exists per prototype; the full marketplace page with filters, grid/list views and comparison selection is step 2.
- The fonts added for the unchosen designs will be removed once a design is picked.

## 12. Outcome

The owner chose Design A. The site-wide rollout is documented in `docs/design-system.md`.

## 13. Deployment and rollback

This change is safe to merge: production output is unchanged apart from one extra `robots.txt` line. Merging to `main` triggers the existing GitHub Pages workflow. To roll back, revert the merge commit on `main` (`git revert -m 1 <merge-sha>`) and push; Pages redeploys the previous output. The site-wide redesign in step 2 will ship on its own branch and pull request, with the same before-and-after checks.
