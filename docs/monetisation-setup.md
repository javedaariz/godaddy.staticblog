# Monetisation and measurement setup (Phase 4)

Everything below is built and **switched off**. Each item switches on when you add its settings as repository variables: GitHub > Settings > Secrets and variables > Actions > **Variables** tab. These values are public (they appear in the page), so they go in Variables, not Secrets. No API keys or passwords are ever needed by this site.

After adding or changing a variable, re-run the deploy: Actions > Deploy to GitHub Pages > Run workflow.

## 1. Analytics (cookieless)

Pick one. A third option, our own admin panel with city-level location, an event log and an audit log, is described in `docs/visitor-analytics.md`.

| | Plausible | Cloudflare Web Analytics |
| --- | --- | --- |
| Cost | Paid subscription (check current pricing) | Free with a Cloudflare account |
| Cookies / consent banner | None needed | None needed |
| Page views, referrers, countries | Yes | Yes |
| Custom events (finder completed, clicks, checkout started) | **Yes** | No |

**Plausible:** add the site in Plausible as `suggestionsblog.co.uk`, then set
- `PUBLIC_ANALYTICS_PROVIDER` = `plausible`
- `PUBLIC_PLAUSIBLE_DOMAIN` = `suggestionsblog.co.uk`
- In Plausible > Site settings > Goals, add custom event goals with these exact names: `finder_completed`, `calculator_completed`, `affiliate_click`, `outbound_click`, `product_viewed`, `checkout_started`, `waitlist_joined`, `enquiry_submitted`, `newsletter_signup`.

**Cloudflare Web Analytics:** add the site under Analytics & Logs > Web Analytics, choose the JavaScript snippet, copy the token (32 characters), then set
- `PUBLIC_ANALYTICS_PROVIDER` = `cloudflare`
- `PUBLIC_CF_BEACON_TOKEN` = the token

The privacy policy updates itself to name the provider. Events never include anything typed into a tool or form (see `src/lib/analytics.ts` and its tests).

## 2. Newsletter (double opt-in)

1. Create the list in your provider (for example Buttondown or MailerLite; check their UK/EU data terms).
2. **Turn on double opt-in** (confirmation email) in the provider.
3. Set `PUBLIC_NEWSLETTER_ACTION` = the provider's embed form URL, `PUBLIC_NEWSLETTER_PROVIDER` = the provider's name, and `PUBLIC_NEWSLETTER_DOUBLE_OPT_IN` = `true`.

The sign-up stays hidden until all of these are set, because the form tells people they will get a confirmation email.

Lead magnet: point the provider's welcome email at `https://www.suggestionsblog.co.uk/downloads/software-cost-comparison.xlsx`.

## 3. Template waiting lists

Set `PUBLIC_WAITLIST_ACTION` to a form endpoint (a tagged form in your newsletter provider, or a form service such as Formspree). The form sends `email`, `product` (the template id) and `list=waitlist`. Only use those addresses to announce that product.

## 4. Consulting enquiries (spam protection)

Already built: honeypot field, a minimum fill time of 3 seconds, a 3-link limit and a block on pasted passwords/keys. In the form service, also turn on its spam filter (Formspree, Basin and Tally all have one) and email notifications. Set `PUBLIC_ENQUIRY_ACTION` to the endpoint.

## 5. Checkout for templates

A template only shows **Buy now** when its file in `src/content/digital-products/` has `status: available`, a `checkoutUrl` on an allowed host (Lemon Squeezy, Paddle, Payhip, Gumroad or Stripe payment links), `licence` and `refunds`. The build refuses anything else.

1. Finish the product and approve it yourself.
2. Create it in a merchant-of-record checkout (handles UK VAT on digital goods).
3. Put the hosted checkout link, licence and refund terms in the product file and set `status: available`.

## 6. Affiliate links

All affiliate settings live in one file: **`src/data/affiliate.ts`**. Until you edit it, every product button links to the official product or retailer page as an ordinary link, so nothing is broken while you wait for approvals.

Where the buttons appear (each one picks up your tracking automatically):

- "Check *product* price" on every comparison card (software and phones), plus a hidden "Search Amazon UK" button on phone cards that appears only once Amazon is approved.
- "Visit *provider*" on every card in the software directory (`/discover/`) and in Software Finder results.
- "Visit *product*" on reviews.

The official destination for each product is in `src/data/product-links.ts` (software comes from `products.ts`). A `link:` in a comparison's front matter overrides it.

**Steps when a programme approves you**

1. Apply using the programme's `joinUrl` in `src/data/affiliate.ts`. Applications need your identity, tax and bank details, so only you can do this.
2. Once approved, edit that programme's entry:
   - `status: 'approved'`
   - `lastVerified: 'YYYY-MM-DD'` (the day you read and accepted the terms)
   - `tracking:` one of
     - `{ link: 'https://xero.partnerlinks.io/abc123' }` a plain tracking link from the dashboard
     - `{ link: 'https://www.awin1.com/cread.php?awinmid=1599&awinaffid=123456&ued={url}' }` a deep link: `{url}` is replaced with the product page we link to
     - `{ param: 'tag', value: 'yourtag-21' }` Amazon Associates (adds `?tag=` to Amazon links)
   - Check `network`, `channels` (must include `'website'`) and `termsUrl` still match what you accepted.
3. If the tracking link's host is not one the build knows (Awin `awin1.com`, Impact `sjv.io`/`pxf.io`/`vxf.io`, PartnerStack `partnerlinks.io`, Tradedoubler), add it to the programme's `hosts`. The build tells you if you forget.
4. Commit. The deploy switches every link for that provider to your tracked link.

**What the build does for paid links**

- `rel="sponsored nofollow noopener"` and an **"Ad"** label in front of the button (CAP advice: "Ad" is the clearest label; "affiliate" on its own is not enough).
- A disclosure at the top of the page, before the first link, saying that we receive a commission (not that we "may").
- The disclosure page and footer list active partners; the Amazon Associates statement appears automatically once Amazon is approved.
- It refuses to build if an approved programme is missing network, terms, website channel or a check date, if the terms were last checked over a year ago, or if the tracking link points at an unknown host. The weekly content-health report warns 30 days before the year is up.

Never put commission rates or payout terms in this repository (it is public); a test checks.

## Emailed results (Phase 7)

Set `PUBLIC_RESULTS_EMAIL_ACTION` to a form service endpoint (for example Formspree or Basin) that supports an autoresponse. The form posts `email`, `consent=yes`, `tool` (finder or software-cost), `result_link`, `result_summary` and an empty honeypot field `website`. In the service:

1. Turn on the autoresponse to the submitted `email`, containing `result_summary` and `result_link`.
2. Turn on spam filtering and drop submissions where `website` is filled.
3. Set retention to 90 days or less, as the privacy policy says.
4. Don't add these addresses to the newsletter: the form doesn't ask for that consent.

The form submits in a new tab (no `fetch()`), so the Content Security Policy needs no change.
