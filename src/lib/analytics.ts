// Cookieless analytics: configuration and the event allow-list. Pure, tested in
// tests/analytics.test.ts. Nothing loads unless a provider is configured, and events carry
// no personal data: only the names and properties listed here, with short, plain values.

export type Provider = 'plausible' | 'cloudflare';

export interface AnalyticsEnv {
  PUBLIC_ANALYTICS_PROVIDER?: string;
  /** Plausible: the site's domain as registered in Plausible. */
  PUBLIC_PLAUSIBLE_DOMAIN?: string;
  /** Plausible script URL. Default is Plausible's hosted script; a self-hosted https URL also works. */
  PUBLIC_PLAUSIBLE_SRC?: string;
  /** Cloudflare Web Analytics site token (public; it appears in the page). */
  PUBLIC_CF_BEACON_TOKEN?: string;
}

export interface AnalyticsConfig {
  provider: Provider;
  src: string;
  attrs: Record<string, string>;
  /** Cloudflare Web Analytics records page views only; custom events need Plausible. */
  events: boolean;
}

const DOMAIN = /^[a-z0-9.-]+\.[a-z]{2,}$/i;
const TOKEN = /^[a-f0-9]{32}$/i;

/** Returns null (no script, no events) unless the configuration is complete and valid. */
export function analyticsConfig(env: AnalyticsEnv): AnalyticsConfig | null {
  const provider = (env.PUBLIC_ANALYTICS_PROVIDER ?? '').trim().toLowerCase();
  if (provider === 'plausible') {
    const domain = (env.PUBLIC_PLAUSIBLE_DOMAIN ?? '').trim();
    const src = (env.PUBLIC_PLAUSIBLE_SRC ?? '').trim() || 'https://plausible.io/js/script.js';
    if (!DOMAIN.test(domain)) return null;
    let url: URL;
    try { url = new URL(src); } catch { return null; }
    if (url.protocol !== 'https:') return null;
    return { provider, src: url.href, attrs: { 'data-domain': domain }, events: true };
  }
  if (provider === 'cloudflare') {
    const token = (env.PUBLIC_CF_BEACON_TOKEN ?? '').trim();
    if (!TOKEN.test(token)) return null;
    return { provider, src: 'https://static.cloudflareinsights.com/beacon.min.js', attrs: { 'data-cf-beacon': JSON.stringify({ token }) }, events: false };
  }
  return null;
}

/** The only events that can be sent, and the only properties each may carry. */
export const events = {
  finder_completed: ['niche', 'job', 'results'],
  calculator_completed: ['tool'],
  comparison_viewed: ['niche', 'slug'],
  affiliate_click: ['product', 'placement'],
  outbound_click: ['product', 'placement'],
  product_viewed: ['product'],
  checkout_started: ['product'],
  waitlist_joined: ['product'],
  enquiry_submitted: ['service'],
  newsletter_signup: ['placement'],
  result_shared: ['tool', 'method'],
} as const satisfies Record<string, readonly string[]>;

export type EventName = keyof typeof events;

// Short, plain values only: no spaces, no @, nothing that could hold an email, name or free text.
const VALUE = /^[a-z0-9][a-z0-9_./-]{0,79}$/i;

/** Returns a safe event, or null if the name is not allowed. Unknown or unsafe properties are dropped. */
export function sanitiseEvent(name: string, props: Record<string, unknown> = {}): { name: EventName; props: Record<string, string> } | null {
  if (!Object.hasOwn(events, name)) return null;
  const allowed = events[name as EventName] as readonly string[];
  const out: Record<string, string> = {};
  for (const key of allowed) {
    const v = props[key];
    if (typeof v === 'number' && Number.isFinite(v)) out[key] = String(Math.round(v));
    else if (typeof v === 'string' && VALUE.test(v)) out[key] = v;
  }
  return { name: name as EventName, props: out };
}
