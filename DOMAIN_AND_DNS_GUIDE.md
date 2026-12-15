# Domain and DNS guide

Last updated: 15 December 2026. Owner decision (15 Dec): move hosting to Cloudflare. **No DNS change is made without your explicit go-ahead for the cut-over step.**

I could not look up the current DNS records from this environment (DNS lookups are blocked here), so step 1 is yours. The repository name suggests the domain is registered with GoDaddy; confirm where it is registered before starting.

## Target setup for suggestionsblog.co.uk

| Item | Now | After cut-over |
| --- | --- | --- |
| Nameservers | Your registrar's | Cloudflare (free plan) |
| `www.suggestionsblog.co.uk` | GitHub Pages | Cloudflare Pages project (custom domain) |
| `suggestionsblog.co.uk` (apex) | Redirects to www (GitHub Pages) | Cloudflare Pages custom domain, redirected to www by a Cloudflare redirect rule |
| Email (MX, SPF, DKIM, DMARC TXT) | Whatever exists today | **Copied unchanged** |
| Verification TXT records (Google, Pinterest, Bing, etc.) | Whatever exists today | Copied unchanged |
| Leads and analytics workers | `*.workers.dev` | Optionally routed at `/api/leads` and a stats subdomain |

Why move nameservers rather than only pointing `www` at Cloudflare: Workers routes on the site's own domain, real 301s on the apex, security headers and Turnstile hostname checks all need the zone on Cloudflare. It is free and reversible.

## Steps

### 1. Export today's DNS (owner, before anything else)
At your registrar, open the DNS management page for `suggestionsblog.co.uk` and export or screenshot every record (type, name, value, TTL, priority). Save it outside the website repo. Note especially MX, TXT (SPF, DKIM, DMARC, site verifications), and any CNAMEs for email or other services. Also note whether DNSSEC is turned on.

### 2. Lower TTLs (optional, a day ahead)
If the registrar allows, set TTLs on `www` and the apex to 300 seconds, so a rollback takes minutes.

### 3. Create the Cloudflare Pages project (no visitor impact)
Cloudflare dashboard > Workers & Pages > Create > Pages > **Direct Upload**, name it e.g. `suggestionsblog`. In GitHub add secrets `CLOUDFLARE_API_TOKEN` (permission "Cloudflare Pages: Edit") and `CLOUDFLARE_ACCOUNT_ID`, and variable `CF_PAGES_PROJECT=suggestionsblog`. Run Actions > Deploy to Cloudflare Pages. Check the `*.pages.dev` URL in the run summary: pages, redirects (`/blog-post1.html`, `/business-software/`), headers (`curl -I`), calculators and the directory.

### 4. Add the site to Cloudflare (no visitor impact yet)
Cloudflare dashboard > Add a domain > `suggestionsblog.co.uk` > Free plan. Cloudflare scans existing records: **compare its list line by line with your export from step 1** and add anything missing, especially email records. Do not change nameservers yet.

### 5. Attach the custom domains in Pages (after step 4)
Pages project > Custom domains > add `www.suggestionsblog.co.uk` and `suggestionsblog.co.uk`. Cloudflare creates the records it needs inside the new zone. Add a redirect rule: `suggestionsblog.co.uk/*` to `https://www.suggestionsblog.co.uk/${1}`, 301, preserving the query string.

### 6. Cut-over (needs your go-ahead)
If DNSSEC is on at the registrar, turn it off first and wait for the registrar to confirm. Then change the nameservers at the registrar to the two Cloudflare shows. Propagation usually takes minutes to a few hours, sometimes up to 24–48 hours. Both hosts serve the same site during propagation, so visitors see no gap.

### 7. Verify
- `https://www.suggestionsblog.co.uk/` serves from Cloudflare (response header `server: cloudflare`, and `cf-ray`).
- Apex redirects to www with a 301; `http://` redirects to `https://`.
- A legacy URL (`/blog-post1.html`) returns a 301 (it was an HTML redirect on GitHub Pages).
- Security headers from `public/_headers` are present.
- Send a test email to and from the domain if you use email on it.
- Search Console: no change needed if you used a Domain property; resubmit the sitemap anyway.

### 8. After a week of stable running
Re-enable DNSSEC in Cloudflare (DNS > Settings) and add the DS record at the registrar. Remove the custom domain from GitHub Pages and turn off the GitHub Pages deploy workflow. Then the repository can be made private (B2) without a paid GitHub plan.

## Rollback
Before step 6: nothing to roll back. After step 6: change the nameservers back to the registrar's (the old records are still there) or, inside Cloudflare, point `www` back to `javedaariz.github.io` as a DNS-only CNAME. Keep the GitHub Pages deploy running until step 8 so this always works.

## Inclusive Inventions domain (Phase 3)
Availability and prices for `inclusiveinventions.com`, `.co.uk`, `.ai`, `.tech` and `.io` will be researched in Phase 3, including renewal prices. No domain is bought without your approval. Once bought, the same Cloudflare setup applies, with `www`, apex, `staging` (protected by Cloudflare Access) and no public `admin` host.
