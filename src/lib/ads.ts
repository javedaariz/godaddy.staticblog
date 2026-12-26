// Display advertising (Google AdSense) configuration. Pure, tested in tests/ads.test.ts.
// Three stages, each switched on by its own variable, so nothing loads by accident:
//   1. PUBLIC_ADSENSE_CLIENT: adds the ownership <meta> tag and /ads.txt, so Google can review
//      the site. No ad script and no cookies.
//   2. PUBLIC_ADSENSE_SLOT_ARTICLE / _COMPARISON: the ad unit ids from the AdSense dashboard.
//   3. PUBLIC_ADS_CONSENT_READY=true: only after publishing the "European regulations" consent
//      message in AdSense > Privacy & messaging. UK law (PECR) needs consent before ad cookies.
// Adverts render only when all three are set.

export type AdPlacement = 'article' | 'comparison';

export interface AdsEnv {
  PUBLIC_ADSENSE_CLIENT?: string;
  PUBLIC_ADSENSE_SLOT_ARTICLE?: string;
  PUBLIC_ADSENSE_SLOT_COMPARISON?: string;
  PUBLIC_ADS_CONSENT_READY?: string;
}

export interface AdsConfig {
  /** Publisher id, "ca-pub-" plus 16 digits. Empty when missing or malformed. */
  client: string;
  slots: Partial<Record<AdPlacement, string>>;
  consentReady: boolean;
  /** true = adverts are shown on pages that have an ad unit. */
  live: boolean;
}

const CLIENT = /^ca-pub-\d{16}$/;
const SLOT = /^\d{6,20}$/;

export function adsConfig(env: AdsEnv): AdsConfig {
  // The dashboard shows both "pub-..." and "ca-pub-..."; accept either.
  const raw = (env.PUBLIC_ADSENSE_CLIENT ?? '').trim();
  const id = raw.startsWith('pub-') ? `ca-${raw}` : raw;
  const client = CLIENT.test(id) ? id : '';
  const slots: AdsConfig['slots'] = {};
  const article = (env.PUBLIC_ADSENSE_SLOT_ARTICLE ?? '').trim();
  const comparison = (env.PUBLIC_ADSENSE_SLOT_COMPARISON ?? '').trim();
  if (SLOT.test(article)) slots.article = article;
  if (SLOT.test(comparison)) slots.comparison = comparison;
  const consentReady = (env.PUBLIC_ADS_CONSENT_READY ?? '').trim() === 'true';
  return { client, slots, consentReady, live: !!client && consentReady && Object.keys(slots).length > 0 };
}

/** Contents of /ads.txt, or null when there is no publisher id. The last field is Google's certification id. */
export function adsTxt(c: AdsConfig): string | null {
  return c.client ? `google.com, ${c.client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n` : null;
}

/**
 * Content Security Policy for a page that carries a Google ad unit. Google does not support a
 * domain allow-list for AdSense (its hosts change) and a static page cannot send a per-request
 * nonce, so script, style, frame and connection rules are widened on those pages only. Every
 * other page keeps the strict hash-based policy, and object-src, base-uri and form-action stay.
 */
export function relaxCspForAds(policy: string): string {
  const widened: Record<string, string> = {
    'script-src': "'self' https: 'unsafe-inline' 'unsafe-eval'",
    'style-src': "'self' https: 'unsafe-inline'",
    'font-src': "'self' https: data:",
    'connect-src': "'self' https:",
    'frame-src': "'self' https:",
  };
  const drop = new Set([...Object.keys(widened), 'script-src-elem', 'script-src-attr', 'style-src-elem', 'style-src-attr']);
  const kept = policy.split(';').map((d) => d.trim()).filter((d) => d && !drop.has(d.split(/\s+/)[0]));
  return [...kept, ...Object.entries(widened).map(([k, v]) => `${k} ${v}`)].join('; ');
}

const CSP_META = /(<meta http-equiv="content-security-policy" content=")([^"]*)(")/i;

/** Relax the CSP <meta> of a built page, only if it contains an ad unit. Returns null when nothing changes. */
export function relaxPage(html: string): string | null {
  if (!html.includes('data-ad-client=')) return null;
  if (!CSP_META.test(html)) throw new Error('Page has an ad unit but no Content Security Policy <meta> tag');
  return html.replace(CSP_META, (_, a: string, policy: string, b: string) => a + relaxCspForAds(policy) + b);
}
