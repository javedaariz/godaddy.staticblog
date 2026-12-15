# Contributing

## Branches

| Branch | Purpose |
| --- | --- |
| `main` | Production. Every merge deploys to www.suggestionsblog.co.uk. Never push directly; never force-push |
| `develop` | Optional integration branch for batching several features before a release |
| `feature/<topic>` or `claude/<topic>` | One change each, branched from `main` |
| `backup/<name>-<date>` | Recovery points. Do not delete or rewrite |

## Workflow

1. Branch from `main`.
2. Make the change. Keep commits small with a clear message (what and why).
3. Run locally: `npm test`, `npm run check`, `npm run build` (includes link and SEO checks), and `npm run test:e2e` if you changed pages or scripts.
4. Push the branch. The **Check** workflow runs audit, secret scan, types, unit tests, build, browser and accessibility tests, and uploads a `site-preview` artefact.
5. Open a pull request using the template. Merge only when Check is green and the change is reviewed.
6. Merging to `main` publishes. If something breaks, revert the merge commit with a new PR (see `docs/deployment-guide.md`).

## Releases

Tag notable releases on `main` as `vYYYY.MM.DD` (for example `v2026.12.15`) with a short changelog in the release notes. A tag is also a rollback point.

## Content rules

Follow `docs/content-templates/` and the editorial policy. Never invent prices, ratings, test results, testimonials or affiliate approvals. Unknown facts are `null` and show as "not confirmed".
