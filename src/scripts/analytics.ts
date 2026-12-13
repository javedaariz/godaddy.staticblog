// Browser side of src/lib/analytics.ts. Components announce events with
//   document.dispatchEvent(new CustomEvent('sb:track', { detail: { name, props } }))
// or a data-track="event" attribute on a link/button (data-track-<prop>="value").
// Events go to Plausible or the self-hosted collector (analytics-worker/) only if one is
// configured; otherwise they are dropped.
import { analyticsConfig, sanitiseEvent } from '../lib/analytics.ts';

const self = analyticsConfig({
  PUBLIC_ANALYTICS_PROVIDER: import.meta.env.PUBLIC_ANALYTICS_PROVIDER,
  PUBLIC_ANALYTICS_ENDPOINT: import.meta.env.PUBLIC_ANALYTICS_ENDPOINT,
});
const endpoint = self?.provider === 'self' ? self.endpoint : undefined;
export const OPT_OUT_KEY = 'sb-analytics-optout';

/** True if this browser opted out on the privacy page, or sends Global Privacy Control. */
export function optedOut(): boolean {
  try { if (localStorage.getItem(OPT_OUT_KEY) === '1') return true; } catch { /* storage blocked */ }
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

/** Self-hosted beacon: page address, referrer and window width only. No cookies, nothing stored. */
function beacon(name: string, props: Record<string, string> = {}) {
  if (!endpoint || optedOut()) return;
  const body = JSON.stringify({ n: name, u: location.href, r: document.referrer || null, w: window.innerWidth, p: props });
  try {
    const blob = new Blob([body], { type: 'text/plain' });
    if (!navigator.sendBeacon?.(endpoint, blob)) fetch(endpoint, { method: 'POST', body: blob, keepalive: true, mode: 'no-cors', credentials: 'omit' }).catch(() => {});
  } catch { /* analytics must never break the page */ }
}

declare global { interface Window { plausible?: (name: string, opts?: { props?: Record<string, string> }) => void } }

const sentOnce = new Set<string>();
// Events that fire as people type: record once per page view.
const ONCE = new Set(['finder_completed', 'calculator_completed']);

export function track(name: string, props: Record<string, unknown> = {}) {
  const e = sanitiseEvent(name, props);
  if (!e) return;
  if (ONCE.has(e.name)) { if (sentOnce.has(e.name)) return; sentOnce.add(e.name); }
  try { window.plausible?.(e.name, { props: e.props }); } catch { /* analytics must never break the page */ }
  beacon(e.name, e.props);
}

export function initAnalytics() {
  beacon('pageview');
  document.addEventListener('sb:track', (ev) => {
    const d = (ev as CustomEvent).detail ?? {};
    track(d.name, d.props);
  });
  // Tools: count a completion once the person has changed an input and paused for 2 seconds.
  // Only the tool name (and finder niche/job) is sent, never the values typed in.
  let timer: number | undefined;
  const onEdit = (ev: Event) => {
    const form = (ev.target as Element | null)?.closest<HTMLFormElement>('form[data-track-complete]');
    if (!form) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const props: Record<string, string> = {};
      if (form.dataset.trackTool) props.tool = form.dataset.trackTool;
      const niche = form.querySelector<HTMLInputElement>('[name=niche]:checked, select[name=niche]')?.value;
      const job = form.querySelector<HTMLInputElement>('[name=job]:checked, select[name=job]')?.value;
      if (niche) props.niche = niche;
      if (job) props.job = job;
      track(form.dataset.trackComplete!, props);
    }, 2000);
  };
  document.addEventListener('input', onEdit);
  document.addEventListener('change', onEdit);

  document.addEventListener('click', (ev) => {
    const el = (ev.target as Element | null)?.closest<HTMLElement>('[data-track], a[data-outbound]');
    if (!el) return;
    const placement = location.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '.') || 'home';
    if (el.dataset.track) {
      const props: Record<string, string> = { placement };
      for (const [k, v] of Object.entries(el.dataset)) if (k.startsWith('track') && k !== 'track' && v) props[k.slice(5).toLowerCase()] = v;
      track(el.dataset.track, props);
    } else {
      track(el.dataset.outbound === 'affiliate' ? 'affiliate_click' : 'outbound_click', { product: el.dataset.product, placement });
    }
  });
}
