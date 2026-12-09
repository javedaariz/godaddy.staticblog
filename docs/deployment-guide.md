# Deployment guide

## How publishing works

- Pull requests and branch pushes run `.github/workflows/ci.yml`: `npm ci`, `npm audit --audit-level=high`, `npm run check`, `npm test`, `npm run build` (with link and SEO checks). A `site-preview` artifact is uploaded. **Nothing is published.**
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

See `.env.example` for local development.

## Local preview

```bash
npm ci
npm run build && npm run preview   # http://localhost:4321
```

## Rollback

Revert the merge commit on `main` (GitHub: open the merged PR > Revert, then merge the revert PR). The deploy workflow republishes the previous build. There is no database or migration to roll back.
