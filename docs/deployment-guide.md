# Deployment guide

## How publishing works

- Pull requests and branch pushes run `.github/workflows/ci.yml`: `npm ci`, `npm audit --audit-level=high`, secret scan, `npm run check`, `npm test`, `npm run build` (with link and SEO checks), then the browser tests (`npm run test:e2e`: journeys, accessibility, injection and CSP checks on desktop and mobile). A `site-preview` artifact is uploaded, and a `playwright-report` artifact if browser tests fail. **Nothing is published.**
- Merging into `main` runs `.github/workflows/deploy.yml`, which builds and deploys to GitHub Pages. **Merging is publishing.**

## Configuration (repository variables)

Settings > Secrets and variables > Actions > Variables. All are public endpoints; never put secrets here.

| Variable | Effect when empty |
| --- | --- |
| `PUBLIC_ENQUIRY_ACTION` | Service enquiry form falls back to email, or is hidden if `PUBLIC_CONTACT_EMAIL` is also empty |
| `PUBLIC_CONTACT_EMAIL` | Contact page shows a set-up notice; mailto fallbacks disabled |
| `PUBLIC_NEWSLETTER_ACTION` | Newsletter box hidden |
| `PUBLIC_ASK_ACTION` | Ask form falls back to email |
| `PUBLIC_SPREADSHEET_FORM_ACTION` | Spreadsheet offered as a direct download only |
| `PUBLIC_NEWSLETTER_DOUBLE_OPT_IN`, `PUBLIC_NEWSLETTER_PROVIDER` | Newsletter stays hidden until double opt-in is confirmed |
| `PUBLIC_WAITLIST_ACTION` | No waiting-list form on planned templates |
| `PUBLIC_RESULTS_EMAIL_ACTION` | No "Email me this result" form (copy link and print still work) |
| `PUBLIC_ANALYTICS_PROVIDER` (+ `PUBLIC_PLAUSIBLE_DOMAIN` or `PUBLIC_CF_BEACON_TOKEN`) | No analytics script |

Full setup steps: `docs/monetisation-setup.md`.

See `.env.example` for local development.

## Local preview

```bash
npm ci
npm run build && node scripts/serve-dist.mjs   # http://localhost:4322, behaves like GitHub Pages
npm run test:e2e        # browser tests (set PW_CHROMIUM_PATH if your Chromium doesn't match Playwright)
npm run lighthouse      # lab scores for key pages (CHROME_PATH if needed)
```

## Rollback

1. Open the merged pull request on GitHub and click **Revert**. GitHub creates a revert PR.
2. Merge the revert PR. The deploy workflow republishes the previous version, usually within 2 minutes.
3. Check the live site, then fix forward on a new branch.

If the deploy itself is broken (as when a dependency update broke `npm ci`), the previous version stays live: GitHub Pages keeps serving the last successful deploy until a new one succeeds. Check Actions > Deploy to GitHub Pages for the failing step.

There is no database or migration to roll back. Repository variables (Settings > Variables) are not versioned: note the old value before changing one, and re-run the deploy after changing it.

## Release checklist

Before merging anything that changes what readers see:

- [ ] CI is green (type check, unit tests, build, link and SEO checks, browser and accessibility tests).
- [ ] New or changed prices have a source and a checked date; unknowns show as "not confirmed".
- [ ] Pages have the right `status`; nothing unpublished appears (the SEO check fails if it does).
- [ ] Any new affiliate link's programme is approved and complete in `src/data/affiliate.ts`.
- [ ] Any new inline script is an Astro `<script>` (hashed by the CSP), never an `onclick=`-style attribute.
- [ ] After merge: Actions > Deploy to GitHub Pages is green, then spot-check the changed pages on the live site.
