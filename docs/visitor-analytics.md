# Visitor analytics panel

Our own admin panel for visitor numbers, location and audit, in `analytics-worker/`. It runs on Cloudflare Workers with a D1 database (both on Cloudflare's free plan), so it works while the site stays on GitHub Pages, and keeps working if hosting moves to Cloudflare Pages (decision D2).

It is one of three analytics options. All three are cookieless and switched off by default:

| | Self-hosted panel (this) | Plausible | Cloudflare Web Analytics |
| --- | --- | --- | --- |
| Cost | Free plan (100k writes a day) | Paid subscription | Free |
| Visitors, pages, referrers, devices | Yes | Yes | Yes |
| Location | Country, region, city | Country, region, city | Country |
| Tracked actions (finder, clicks) | Yes | Yes | No |
| Raw event log and CSV export | Yes | CSV of aggregates | No |
| Admin audit log, ingest validation | Yes | No | No |
| You run it | Yes (one-time setup, then automatic) | No | No |

## What the panel shows

- **Dashboard:** visitors, page views, pages per visitor, bounce rate, countries, each compared with the previous period. A daily chart (with a table view), and top pages, referrers, countries, cities, devices, browsers, operating systems, UTM campaigns and tracked actions. Click any row to filter the whole dashboard by it (for example, only visitors from Manchester). "Live now" counts visitors in the last 30 minutes.
- **Event log:** every page view and tracked action, newest first, with time, page, referrer, campaign, location, device and the day's visitor code. Filters apply here too. **Export CSV** downloads the rows (cells that start with `=`, `+`, `-` or `@` are neutralised so a spreadsheet can't run them).
- **Audit and validation:**
  - Events stored, oldest day kept, last event received.
  - Every beacon counted per day by outcome: accepted, bot, opted out (Global Privacy Control), wrong origin, invalid, too large. Accepted should equal the events stored for that day.
  - Admin access log: sign-ins, failed sign-ins, dashboard views, event log views, CSV exports and automatic deletions, with time, country and browser.
- **Privacy:** a summary of what is and isn't recorded.

## What is stored (and what isn't)

| Stored | Not stored |
| --- | --- |
| UTC time, page path | IP address |
| Referring host (e.g. `google.co.uk`) | Query strings (except `utm_source`, `utm_medium`, `utm_campaign`) |
| Country, region, city from Cloudflare's network | Full referrer URL or search terms |
| Device type, browser family, OS family | Full user agent, versions, screen size |
| A daily visitor code | Cookies, local storage or any device identifier |
| Allow-listed action names and properties (`src/lib/analytics.ts`) | Anything typed into a form or tool |

**The daily visitor code** is `SHA-256(daily salt | IP | user agent | site)`, cut to 32 hex characters. The salt is random, made fresh each UTC day, and deleted the next day. Once it is gone, nobody (including you or Cloudflare) can recompute a code from an IP address, and the same person gets a different code each day. That is why "visitors" are counted per day and added up: the same person on two days counts twice. Plausible uses the same method.

**Retention:** raw events and validation counts are deleted after `RETENTION_DAYS` (395 days, about 13 months, the privacy policy says 13 months). The admin audit log is kept for 2 years. A daily cron job does the deletion and records it in the audit log.

**Opt-outs:** browsers that send Global Privacy Control are not counted (set `RESPECT_GPC = "false"` to change that). The privacy page has a "Don't count my visits" button that saves the choice in that browser; storing it is at the visitor's request, so it needs no consent.

**UK GDPR and PECR:** nothing is stored on or read from the visitor's device, so PECR consent is not needed. The privacy policy switches automatically to describe the panel (lawful basis: legitimate interests; Cloudflare as processor; retention; opt-out) when `PUBLIC_ANALYTICS_PROVIDER=self`. ⚖️ Have this checked as part of the legal review in `docs/manual-actions.md`, and record a short legitimate interests assessment.

## Security

- The panel and API need the `ADMIN_TOKEN` secret (24+ characters; use 32+ random ones). The token is compared in constant time and kept only in the browser tab's session storage. After 20 failed sign-ins in 15 minutes, the API refuses sign-ins for 15 minutes.
- Strict Content Security Policy on the panel (no inline scripts, no third parties), `X-Frame-Options: DENY`, `noindex`, `no-store`.
- All values are written to the page as text, never HTML, and all SQL uses bound parameters.
- Beacons are accepted only from the origins in `ALLOWED_ORIGINS`, for pages on `SITE_HOSTS`, under 2 KB.
- Optional extra lock: put the worker behind **Cloudflare Access** (Zero Trust, free for up to 50 users) so only your email can reach `/admin/` and `/api/`. Leave `/collect` open.

## One-time setup (about 15 minutes)

1. **Cloudflare account** (free): sign up at dash.cloudflare.com if you don't have one.
2. **Create the database and deploy**, on your computer:
   ```bash
   cd analytics-worker
   npm install
   npx wrangler login
   npx wrangler d1 create suggestionsblog-analytics   # copy the database_id it prints
   ```
   Paste the id over `00000000-0000-0000-0000-000000000000` in the first `[[d1_databases]]` block of `wrangler.toml` (or set it as the `CF_D1_DATABASE_ID` repository variable and let the workflow do it, step 4).
   ```bash
   npx wrangler secret put ADMIN_TOKEN      # paste a long random token; keep it in your password manager
   npm run deploy                           # applies the database tables, then deploys
   ```
   Wrangler prints the worker's address, such as `https://suggestionsblog-analytics.<your-subdomain>.workers.dev`. Optional: give it a nicer address such as `stats.suggestionsblog.co.uk` (Workers > the worker > Settings > Domains & Routes; the domain must be on Cloudflare).
3. **Switch the site over**: in GitHub, Settings > Secrets and variables > Actions > Variables:
   - `PUBLIC_ANALYTICS_PROVIDER` = `self`
   - `PUBLIC_ANALYTICS_ENDPOINT` = the worker address from step 2 (origin only, e.g. `https://suggestionsblog-analytics.example.workers.dev`)

   The next deploy of the site starts sending page views. The privacy page updates itself.
4. **Optional, automatic deploys** of later worker changes: add secrets `CLOUDFLARE_API_TOKEN` (a token with Workers Scripts Edit and D1 Edit) and `CLOUDFLARE_ACCOUNT_ID`, and the variable `CF_D1_DATABASE_ID`. The **Deploy analytics worker** workflow then runs when `analytics-worker/` changes on `main`. Without them it skips.
5. Open `https://<worker address>/admin/`, sign in with the token, and check **Audit & validation** after a few visits.

## Try it locally

```bash
cd analytics-worker && npm install
npm run dev            # local database + worker on http://localhost:8787; prints a local admin token
npm run seed:dev       # optional: fills the LOCAL database with made-up sample visits
```

In another terminal, build the site against it and visit a few pages:

```bash
PUBLIC_ANALYTICS_PROVIDER=self PUBLIC_ANALYTICS_ENDPOINT=http://localhost:8787 npm run build && npm run preview
```

Headless browsers are counted as bots, so use a normal browser.

## Files

- `analytics-worker/src/index.ts`: routes, collection, admin API, retention job.
- `analytics-worker/src/lib.ts`: validation, hashing, user agent and referrer clean-up (tested in `tests/analytics-worker.test.ts`).
- `analytics-worker/src/panel/`: the admin panel (HTML, JS and CSS served by the worker).
- `analytics-worker/migrations/`: database tables.
- `src/scripts/analytics.ts`: the site's beacon and opt-out; `src/lib/analytics.ts`: configuration and the event allow-list shared by both.

## Inclusive Inventions (second site)

The same worker code runs a second time as **`inclusive-analytics`**, with its own D1 database (`inclusive-analytics`, created 16 Dec 2026), so the two sites' figures never mix. Its settings are the `[env.inclusive]` block in `analytics-worker/wrangler.toml`.

- Deployed by Cloudflare Workers Builds from this repository: root directory `/analytics-worker`, deploy command `npx wrangler d1 migrations apply DB --remote --env inclusive && npx wrangler deploy --env inclusive`.
- Its admin panel is at `https://inclusive-analytics.suggestionsblog-analytics.workers.dev/admin/` and needs its own `ADMIN_TOKEN` secret on that worker.
- The site sends beacons when the Pages variable `PUBLIC_ANALYTICS_ENDPOINT` is set to the worker's URL.
