// Which income streams are live in this build, and what each one still needs.
// Run: npm run report:monetisation. Also printed at the end of every build, so the Cloudflare
// Pages build log shows it with the real settings. Never fails the build. Prints no ids.
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { programmes } from '../src/data/affiliate.ts';
import { sponsors } from '../src/data/sponsors.ts';
import { deals } from '../src/data/deals.ts';
import { softwarePlans } from '../src/data/software-plans.ts';
import { isReady } from '../src/lib/outbound.ts';
import { adsConfig } from '../src/lib/ads.ts';
import { sponsorExpiry } from '../src/lib/sponsors.ts';
import { liveDeals } from '../src/lib/deals.ts';
import { analyticsConfig } from '../src/lib/analytics.ts';
import { safeFormAction } from '../src/lib/forms.ts';

const env = process.env;
const now = new Date();
const rows: [string, boolean, string][] = [];

const open = programmes.filter((p) => p.channels.includes('website') && p.joinUrl);
const ready = programmes.filter((p) => isReady(p, now));
rows.push(['Affiliate links', ready.length > 0, ready.length ? `${ready.map((p) => p.name).join(', ')} (${ready.length} of ${open.length} open programmes)` : `Apply to a programme (${open.length} open), then paste the tracking link in src/data/affiliate.ts`]);

const ads = adsConfig(env);
rows.push(['Display ads', ads.live, ads.live ? `On: ${Object.keys(ads.slots).join(', ')}` : `Missing: ${[!ads.client && 'PUBLIC_ADSENSE_CLIENT', !Object.keys(ads.slots).length && 'PUBLIC_ADSENSE_SLOT_ARTICLE or _COMPARISON', !ads.consentReady && 'PUBLIC_ADS_CONSENT_READY'].filter(Boolean).join(', ')}`]);

const running = sponsors.filter((s) => +now >= Date.parse(s.starts) && now < sponsorExpiry(s));
rows.push(['Sponsors', running.length > 0, running.length ? running.map((s) => `${s.name} until ${s.ends}`).join(', ') : 'No current sponsor in src/data/sponsors.ts']);

const products = readdirSync('src/content/digital-products').filter((f) => f.endsWith('.md')).map((f) => parse(readFileSync(`src/content/digital-products/${f}`, 'utf8').split(/^---$/m)[1]) as { title: string; status: string });
const onSale = products.filter((p) => p.status === 'available');
rows.push(['Templates for sale', onSale.length > 0, onSale.length ? onSale.map((p) => p.title).join(', ') : `0 of ${products.length} finished and linked to a checkout`]);

const enquiries = !!(safeFormAction(env.PUBLIC_ENQUIRY_ACTION) || env.PUBLIC_CONTACT_EMAIL);
rows.push(['Consulting and advertising enquiries', enquiries, enquiries ? 'Form is open' : 'Missing: PUBLIC_ENQUIRY_ACTION']);

const newsletter = !!safeFormAction(env.PUBLIC_NEWSLETTER_ACTION) && env.PUBLIC_NEWSLETTER_DOUBLE_OPT_IN === 'true';
rows.push(['Newsletter', newsletter, newsletter ? 'Sign-up is open' : 'Missing: PUBLIC_NEWSLETTER_ACTION, PUBLIC_NEWSLETTER_DOUBLE_OPT_IN=true']);

const current = liveDeals(deals, softwarePlans, now);
rows.push(['Deals page', current.length > 0, current.length ? `${current.length} offers; next one expires ${new Date(Math.min(...current.map((d) => +d.expires))).toISOString().slice(0, 10)}` : 'No offer confirmed in the last 30 days (src/data/deals.ts)']);

const analytics = analyticsConfig(env);
rows.push(['Click counting', !!analytics?.events, analytics?.events ? `On (${analytics.provider})` : 'Missing: an analytics provider that records events']);

console.log('Monetisation status');
for (const [name, live, note] of rows) console.log(`  ${live ? 'LIVE' : 'off '}  ${name}: ${note}`);
