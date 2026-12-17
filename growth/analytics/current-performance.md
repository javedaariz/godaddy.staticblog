# Current search and analytics performance

Last updated: 17 December 2026.

## Status: no performance data available to this workflow

No figures are reported below because none could be retrieved with authorisation. Nothing here is estimated.

| Source | State (checked 17 Dec 2026) | Evidence |
| --- | --- | --- |
| Google Search Console | Not connected to this workflow. A Google site-verification TXT record exists on the domain (DNS scan in `PROJECT_STATUS.md`), so the owner may already have a property | No connector or export available |
| Bing Webmaster Tools | Not connected | `SEO_STRATEGY.md` lists it as an owner action |
| Site analytics | **Live**: the self-hosted cookieless panel (Cloudflare Worker + D1). The live privacy policy describes "our own privacy-friendly statistics tool" on Cloudflare (page last updated 13 Dec 2026) | Its admin panel needs the owner's admin token; this workflow does not hold it and must not |
| Provider (outbound) clicks | Tracked by the same panel as `affiliate_click` / outbound events | Same as above |
| Affiliate networks | No programme joined, so no click or conversion data exists | `src/data/affiliate.ts`: all `not-applied` |

Search Console data would in any case be thin: most commercial pages went live between 8 and 14 Dec 2026, and the domain moved to Cloudflare on 15 Dec.

## What the owner needs to export (about 10 minutes)

### 1. Google Search Console

1. Open Search Console and choose the `suggestionsblog.co.uk` property (Domain property). If none exists, create it: Add property → Domain → `suggestionsblog.co.uk`, add the TXT record at Cloudflare DNS, then submit `https://www.suggestionsblog.co.uk/sitemap-index.xml` under Sitemaps.
2. Performance → Search results. Tick **Total clicks, Total impressions, Average CTR, Average position**.
3. For each date range **Last 7 days**, **Last 28 days** and **Last 3 months**: click **Export → Download CSV** (the zip contains Queries, Pages, Countries, Devices, Search appearance, Dates).
4. Add a **Compare** export: Date → Compare → "Last 28 days vs previous period" → Export. This gives declining pages and emerging queries.
5. Put the zips in the project's shared files under `growth/exports/gsc/` (or attach them in the thread).
6. Indexing → Pages → Export: shows which of the 85 sitemap URLs are indexed.

### 2. Bing Webmaster Tools

Sign in → Add site → "Import from Google Search Console" → then Search Performance → Export (same three ranges).

### 3. Site analytics panel

From the panel, export (or screenshot) for the last 7 and 28 days: top pages, referrers, countries (UK share), devices (mobile share), and tracked actions (`affiliate_click`, `calculator_completed`, enquiry and finder events). No personal data is needed.

### Alternative: a connector

A Search Console connector (for example one of the marketing-analytics connectors in the Claude connector directory) would let this workflow pull the same reports on a schedule. Only connect one you trust with read access to Search Console.

## Analyses ready to run once data arrives

All scripted from the CSVs, no manual guessing:

- Top queries and pages for 7/28/90 days.
- High impressions, low CTR: queries with ≥100 impressions and CTR below the site median for their position band.
- Striking distance: queries at average position 5–30, grouped by landing page.
- Declining pages: 28-day clicks down ≥30% vs previous period with ≥20 clicks before.
- Emerging queries: zero impressions in the previous period, ≥20 now.
- UK traffic share (Countries) and mobile share (Devices) and mobile CTR vs desktop.
- Pages generating provider clicks: join panel `affiliate_click` counts to landing pages.
