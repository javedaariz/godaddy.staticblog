# Leads worker (enquiry storage)

`leads-worker/` is a Cloudflare Worker with its own D1 database. It receives enquiry forms from SuggestionsBlog (and later the Inclusive Inventions site), checks them again on the server, and stores them for follow-up. Free plan limits: `COST_ESTIMATE.md`.

## What it does

| Endpoint | Who | What |
| --- | --- | --- |
| `POST /leads` | Website forms (allowed origins only) | Validates with the same rules as the browser (`src/lib/enquiry.ts`), refuses credentials in messages, checks Cloudflare Turnstile, rate-limits (default 5 per visitor per hour), stores the lead with status `new`, and optionally pings `NOTIFY_WEBHOOK` with no personal data |
| `GET /api/leads?status=new` | You, with `Authorization: Bearer <ADMIN_TOKEN>` | Lists leads, newest first |
| `GET /admin/` | You | **Enquiries inbox** (see below). A static page; it holds no data until you sign in with `ADMIN_TOKEN` |
| `GET /api/leads/<id>` | You | One lead with its history and follow-up (recorded in the audit table) |
| `POST /api/leads/<id>/status` | You | Body `{"status":"contacted"}`. Statuses: new, contacted, qualified, discovery-scheduled, discovery-completed, proposal-preparation, proposal-sent, negotiation, won, lost, deferred. Old `consultation-scheduled` rows show as `discovery-scheduled` |
| `POST /api/leads/<id>/notes` | You | Body `{"kind":"email","text":"..."}`. Kinds: note, email, call, meeting. Anything but `note` also sets the last-contact date |
| `POST /api/leads/<id>/followup` | You | Body `{"owner":"...","next_action":"...","next_action_due":"YYYY-MM-DD"}` |
| `GET /api/leads.csv` | You | CSV export (formula-safe cells); recorded in the audit table |
| `DELETE /api/leads/<id>` | You | Erases a lead (for deletion requests) |
| Daily cron 03:30 UTC | | Deletes leads 730 days after creation or last contact, and old rate-limit data |

Not stored: IP address, user agent, cookies. Rate limiting uses a SHA-256 of a random daily salt plus the IP; salts are deleted daily so the codes cannot be linked later.

A repeat enquiry from the same email within 30 days is flagged as a possible duplicate (it is still stored).

## Email to your inbox

Each new enquiry can be emailed to you through Cloudflare Email Service (the `EMAIL` binding in `wrangler.toml`). The email lists every field, warns about duplicates, links to the inbox page, and has **Reply-To set to the enquirer**, so pressing Reply in your mail app answers them directly. Sending failures never fail the visitor's form: the lead is already stored, and the result (`sent` or `failed <code>`) is in the audit table as `notify_email`.

Needs, all in the Cloudflare dashboard (owner only):
1. **Email Routing on the sending domain** (e.g. `inclusiveinventions.com`): Email > Email Routing > enable. This adds MX and TXT (SPF/DKIM) records to the domain's DNS, so check nothing else receives mail for that domain first.
2. **A destination address** (your normal inbox) under Email Routing > Destination addresses, verified from the email Cloudflare sends. On Workers Free, Email Service only sends to verified destinations, which is all this needs. Optionally add a custom address such as `hello@inclusiveinventions.com` that forwards to the same inbox, to publish on the site.
3. **Worker variables** (Settings > Variables and secrets; not in `wrangler.toml`, because this repo is public): `NOTIFY_EMAIL_TO` = the verified inbox, `NOTIFY_EMAIL_FROM` = an address on the routed domain such as `enquiries@inclusiveinventions.com`, and optionally `NOTIFY_EMAIL_SITES=www.inclusiveinventions.com` to email only about that site. Without both addresses no email is sent.

An automatic acknowledgement to the enquirer is **not** built: sending to unverified addresses needs Workers Paid (USD 5 a month, 3,000 emails included), which needs approval.

## Spam protection

Before anything is stored:
- A Cloudflare Turnstile check, verified on the server. The token must have been solved on one of the `ALLOWED_ORIGINS` hosts.
- Only those origins are accepted.
- A hidden honeypot field, plus a minimum time to fill in the form. Bots that trip these get a fake "sent" reply and nothing is stored.
- A limit of 5 submissions per visitor per hour.
- Messages containing passwords or keys are refused.

Before anything is emailed, to protect your inbox (the enquiry is still saved and shown on the inbox page):
- No email for a repeat enquiry from the same address within 30 days.
- No email for a message with 3 or more links, which is typical of SEO and link spam.
- At most `NOTIFY_EMAIL_DAILY_MAX` emails a day (default 20). If the cap is reached, it shows in the Problems box on the inbox page.

The email's Reply-To is the enquirer, so a reply never goes to the sending address.

## Enquiries inbox

Open `https://inclusive-leads.<your-subdomain>.workers.dev/admin/` and sign in with `ADMIN_TOKEN` (kept only in that browser tab). You can filter by status, site and text; open an enquiry; **Reply by email** (opens your mail app addressed to the enquirer); change the pipeline status; set owner, next action and due date (overdue items get a badge); log emails, calls, meetings and notes; download CSV; and delete for erasure requests. The page has a strict CSP, no third-party code, and writes all data as text.

The new tables (`lead_notes`, `lead_followup`) are created automatically on first request, so the existing deploy command works unchanged. `migrations/0002_pipeline.sql` holds the same schema and also renames the old status, for `wrangler d1 migrations apply`.

For later: put `/admin/*` and `/api/*` behind Cloudflare Access (free for up to 50 users) for a second sign-in factor.

## Set up

Done in the Cloudflare dashboard on 15 Dec 2026:
- Turnstile widget `suggestionsblog-enquiry` (Managed, hostname `suggestionsblog.co.uk`, which covers `www`). Site key `0x4AAAAAAGwzUSJGiHZa7EQy` (public). The secret key stays in Cloudflare.
- D1 database `inclusive-leads` (id in `wrangler.toml`), with `migrations/0001_init.sql` applied through the D1 console and recorded in `d1_migrations`, so `wrangler d1 migrations apply` starts at 0002.

Still to do:
1. Deploy the worker: Workers & Pages > Create > Import a repository > `godaddy.staticblog`, root directory `leads-worker`, deploy command `npx wrangler deploy`, build watch path `leads-worker/*`. (Or the GitHub workflow: secrets `CLOUDFLARE_API_TOKEN` with Workers Scripts: Edit and D1: Edit, and `CLOUDFLARE_ACCOUNT_ID`.)
2. Owner only, in the worker's Settings > Variables and secrets: `ADMIN_TOKEN` (random 32+ characters from a password manager) and `TURNSTILE_SECRET` (Turnstile > suggestionsblog-enquiry > secret key), plus `TURNSTILE_SECRET_2` if the Inclusive Inventions site uses its own widget. Optional `NOTIFY_WEBHOOK`.
3. Site variables (Pages project settings and GitHub Actions variables): `PUBLIC_ENQUIRY_ACTION=https://inclusive-leads.<your-subdomain>.workers.dev/leads` and `PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAGwzUSJGiHZa7EQy`. Set them only after step 2, or the form's submissions will be refused.
4. Send a test enquiry and check it with the `curl` command above, then delete it.

After the DNS move, uncomment the `routes` line in `wrangler.toml` so the worker answers on `https://www.suggestionsblog.co.uk/api/leads` (same origin) and update `PUBLIC_ENQUIRY_ACTION`.

## Troubleshooting

Problems from the last 7 days appear in a box at the top of the enquiries inbox (`GET /api/problems`). Each entry shows Cloudflare's own error code and no personal data.

| Shown | Meaning | Fix |
| --- | --- | --- |
| `turnstile_failed`: `invalid-input-secret` | The secret is wrong or has been rotated | Paste the widget's current secret into `TURNSTILE_SECRET` again |
| `turnstile_failed`: `invalid-input-response` (with every secret) | The site uses a widget whose secret the worker doesn't have | Find the widget whose site key matches the site's `PUBLIC_TURNSTILE_SITE_KEY`, then put its secret in `TURNSTILE_SECRET_2` |
| `turnstile_failed`: `timeout-or-duplicate` | The token expired (older than 5 minutes) or was already used | The visitor should tick the box again. If this keeps happening, investigate |
| `turnstile_failed`: `missing token` | The form sent no token | Check that the widget is inside the `<form>` |
| `notify_email`: `skipped daily cap` | More than `NOTIFY_EMAIL_DAILY_MAX` enquiries arrived today | Check the inbox page. Raise the cap if they are genuine |
| `turnstile_failed`: `hostname not allowed` | The token was solved on a site that isn't in `ALLOWED_ORIGINS` | Add the site to `ALLOWED_ORIGINS` if it is yours |
| `notify_email`: `failed E_…` | Email Service refused the message | See the error list in the Cloudflare Email Service docs. `E_RECIPIENT_PLAN_RESTRICTED` means `NOTIFY_EMAIL_TO` is not a verified destination. `E_SENDER_DOMAIN_NOT_CONFIGURED` means Email Routing is off for the `NOTIFY_EMAIL_FROM` domain |

Each site can have its own Turnstile widget. The worker accepts `TURNSTILE_SECRET` and an optional `TURNSTILE_SECRET_2`, and tries the second only when Cloudflare says the first doesn't match.

## Tested

`tests/leads-worker.test.ts` (23 tests: inbox protection, Turnstile hostname check, second Turnstile secret and failure logging, storage without IP, multipart and JSON bodies, origin checks, validation, credential refusal, honeypot and timing, Turnstile, rate limit, webhook privacy, admin auth, status changes, CSV injection, deletion, retention, email notification and reply-to, no email when unconfigured or for other sites, email failure not failing the form, header injection, duplicate flag, notes and follow-ups, panel CSP, legacy statuses). Also run end to end against a local D1 with `wrangler dev` on 15 Dec 2026: preflight 204, valid lead 200, foreign origin 403, invalid 422 with field errors, list/status/CSV/delete with token 200, without token 401.

17 Dec 2026, local `wrangler dev` with D1 and the Email Service simulator: two synthetic enquiries from the same address both stored, both emailed (From "Website enquiries", subject "New enquiry: Other from Test Person (Test Ltd)"), the second marked as a possible duplicate. In Chromium: wrong token refused, list and detail shown, status change, follow-up, email note (sets last contact) and search filter all worked with no script errors. Not yet tested against real Cloudflare email delivery, which needs the setup above.
