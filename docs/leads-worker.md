# Leads worker (enquiry storage)

`leads-worker/` is a Cloudflare Worker with its own D1 database. It receives enquiry forms from SuggestionsBlog (and later the Inclusive Inventions site), checks them again on the server, and stores them for follow-up. Free plan limits: `COST_ESTIMATE.md`.

## What it does

| Endpoint | Who | What |
| --- | --- | --- |
| `POST /leads` | Website forms (allowed origins only) | Validates with the same rules as the browser (`src/lib/enquiry.ts`), refuses credentials in messages, checks Cloudflare Turnstile, rate-limits (default 5 per visitor per hour), stores the lead with status `new`, and optionally pings `NOTIFY_WEBHOOK` with no personal data |
| `GET /api/leads?status=new` | You, with `Authorization: Bearer <ADMIN_TOKEN>` | Lists leads, newest first |
| `POST /api/leads/<id>/status` | You | Body `{"status":"contacted"}`. Statuses: new, qualified, contacted, consultation-scheduled, proposal-sent, won, lost |
| `GET /api/leads.csv` | You | CSV export (formula-safe cells); recorded in the audit table |
| `DELETE /api/leads/<id>` | You | Erases a lead (for deletion requests) |
| Daily cron 03:30 UTC | | Deletes leads 730 days after creation or last contact, and old rate-limit data |

Not stored: IP address, user agent, cookies. Rate limiting uses a SHA-256 of a random daily salt plus the IP; salts are deleted daily so the codes cannot be linked later.

A visual lead dashboard comes with the admin portal (Phase 6, behind Cloudflare Access). Until then use the API, for example:

```bash
curl -H "Authorization: Bearer $ADMIN_TOKEN" https://inclusive-leads.<your-subdomain>.workers.dev/api/leads
```

## Set up (owner, about 15 minutes, free)

1. Cloudflare dashboard > Turnstile > Add widget: hostnames `www.suggestionsblog.co.uk` and `suggestionsblog.co.uk`, mode Managed. Copy the **site key** and **secret key**.
2. On your PC, in `leads-worker/`: `npm ci`, `npx wrangler login`, `npx wrangler d1 create inclusive-leads`. Note the database id.
3. `npx wrangler secret put ADMIN_TOKEN` (paste a random string of 32+ characters, e.g. from a password manager), then `npx wrangler secret put TURNSTILE_SECRET`. Optional: `npx wrangler secret put NOTIFY_WEBHOOK` (an https webhook, e.g. a Slack or Discord incoming webhook).
4. GitHub repo > Settings > Secrets and variables > Actions: secrets `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, D1: Edit) and `CLOUDFLARE_ACCOUNT_ID`; variable `CF_LEADS_D1_DATABASE_ID`. Run Actions > Deploy leads worker.
5. Variables for the site: `PUBLIC_ENQUIRY_ACTION=https://inclusive-leads.<your-subdomain>.workers.dev/leads` and `PUBLIC_TURNSTILE_SITE_KEY=<site key>`. The next deploy points the form at the worker; the privacy policy switches its wording automatically.
6. Send a test enquiry from the live site and check it with the `curl` command above, then delete it.

After the DNS move, uncomment the `routes` line in `wrangler.toml` so the worker answers on `https://www.suggestionsblog.co.uk/api/leads` (same origin) and update `PUBLIC_ENQUIRY_ACTION`.

## Tested

`tests/leads-worker.test.ts` (13 tests: storage without IP, multipart and JSON bodies, origin checks, validation, credential refusal, honeypot and timing, Turnstile, rate limit, webhook privacy, admin auth, status changes, CSV injection, deletion, retention). Also run end to end against a local D1 with `wrangler dev` on 15 Dec 2026: preflight 204, valid lead 200, foreign origin 403, invalid 422 with field errors, list/status/CSV/delete with token 200, without token 401.
