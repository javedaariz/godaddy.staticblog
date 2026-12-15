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

## Set up

Done in the Cloudflare dashboard on 15 Dec 2026:
- Turnstile widget `suggestionsblog-enquiry` (Managed, hostname `suggestionsblog.co.uk`, which covers `www`). Site key `0x4AAAAAAGwzUSJGiHZa7EQy` (public). The secret key stays in Cloudflare.
- D1 database `inclusive-leads` (id in `wrangler.toml`), with `migrations/0001_init.sql` applied through the D1 console and recorded in `d1_migrations`, so `wrangler d1 migrations apply` starts at 0002.

Still to do:
1. Deploy the worker: Workers & Pages > Create > Import a repository > `godaddy.staticblog`, root directory `leads-worker`, deploy command `npx wrangler deploy`, build watch path `leads-worker/*`. (Or the GitHub workflow: secrets `CLOUDFLARE_API_TOKEN` with Workers Scripts: Edit and D1: Edit, and `CLOUDFLARE_ACCOUNT_ID`.)
2. Owner only, in the worker's Settings > Variables and secrets: `ADMIN_TOKEN` (random 32+ characters from a password manager) and `TURNSTILE_SECRET` (Turnstile > suggestionsblog-enquiry > secret key). Optional `NOTIFY_WEBHOOK`.
3. Site variables (Pages project settings and GitHub Actions variables): `PUBLIC_ENQUIRY_ACTION=https://inclusive-leads.<your-subdomain>.workers.dev/leads` and `PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAGwzUSJGiHZa7EQy`. Set them only after step 2, or the form's submissions will be refused.
4. Send a test enquiry and check it with the `curl` command above, then delete it.

After the DNS move, uncomment the `routes` line in `wrangler.toml` so the worker answers on `https://www.suggestionsblog.co.uk/api/leads` (same origin) and update `PUBLIC_ENQUIRY_ACTION`.

## Tested

`tests/leads-worker.test.ts` (13 tests: storage without IP, multipart and JSON bodies, origin checks, validation, credential refusal, honeypot and timing, Turnstile, rate limit, webhook privacy, admin auth, status changes, CSV injection, deletion, retention). Also run end to end against a local D1 with `wrangler dev` on 15 Dec 2026: preflight 204, valid lead 200, foreign origin 403, invalid 422 with field errors, list/status/CSV/delete with token 200, without token 401.
