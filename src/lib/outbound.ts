// Outbound and affiliate link rules. Pure functions, tested in tests/outbound.test.ts.
//
// - Every outbound commercial link must be https and point at a host we have allow-listed
//   for that provider. No user-supplied URLs, no redirect parameters: there is no open redirect.
// - A link is only treated as an affiliate (paid) link when its programme is approved, active
//   and has tracking details. Then it gets rel="sponsored nofollow" and a visible "Ad" label
//   (ASA/CAP: "Ad" is the clearest label; "affiliate" alone is not enough). Otherwise it stays
//   an ordinary link to the official page, so every link works before any programme approves you.
// - Nothing here knows about commission. Affiliate data must never be imported by the
//   ranking or pricing code (src/lib/pricing.ts, src/lib/software-finder.ts); a test checks this.

export type ProgrammeStatus = 'not-applied' | 'applied' | 'approved' | 'rejected' | 'inactive';

/**
 * Tracking details from the affiliate network, pasted in once a programme approves you.
 * - { link }: the tracking link from the network dashboard. If it contains {url}, that is
 *   replaced with the page we link to (a deep link); otherwise every link goes to `link` as is.
 * - { param, value }: adds ?param=value to the official URL (Amazon: param "tag", value "yourtag-21").
 */
export type Tracking = { link: string } | { param: string; value: string };

/** Click-tracking hosts each network uses. A tracked link must point at one of these or at the programme's own hosts. */
export const networkHosts: Record<string, string[]> = {
  Awin: ['awin1.com'],
  Impact: ['sjv.io', 'pxf.io', 'vxf.io'],
  PartnerStack: ['partnerlinks.io'],
  Tradedoubler: ['tradedoubler.com'],
  'Amazon Associates': ['amazon.co.uk'],
  Direct: [],
};

export interface Programme {
  id: string;
  /** Provider or programme name. */
  name: string;
  /** Affiliate network, e.g. "Awin", "Impact", "Direct". null = not known yet. */
  network: string | null;
  status: ProgrammeStatus;
  /** Promotional channels the programme terms permit, e.g. ["website", "newsletter"]. */
  channels: string[];
  /** Hosts a link for this provider may point at (official site and, once approved, tracking hosts). */
  hosts: string[];
  /** Public URL of the programme terms, once known. */
  termsUrl: string | null;
  /** ISO date the status and terms were last checked. null = never. */
  lastVerified: string | null;
  /** Products on this site the programme covers (product ids or plan ids). */
  products: string[];
  /** Public page where you apply to the programme. */
  joinUrl?: string | null;
  /** Your tracking details. null until you are approved. See the Tracking type. */
  tracking?: Tracking | null;
}

export interface LinkCheck { ok: boolean; error?: string; host?: string }

/** Host matches when equal or a subdomain of an allowed host. */
export function hostAllowed(host: string, allowed: string[]): boolean {
  const h = host.toLowerCase().replace(/\.$/, '');
  return allowed.some((a) => {
    const x = a.toLowerCase();
    return h === x || h.endsWith('.' + x);
  });
}

export function checkDestination(url: string, allowed: string[]): LinkCheck {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { ok: false, error: 'Not a valid absolute URL' };
  }
  if (u.protocol !== 'https:') return { ok: false, error: 'Only https links are allowed' };
  if (u.username || u.password) return { ok: false, error: 'Credentials in URL are not allowed' };
  if (!hostAllowed(u.hostname, allowed)) return { ok: false, error: `Host ${u.hostname} is not allow-listed` };
  return { ok: true, host: u.hostname };
}

export function programmeFor(url: string, programmes: Programme[]): Programme | undefined {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return undefined;
  }
  return programmes.find((p) => hostAllowed(host, p.hosts));
}

export const isPaid = (p: Programme | undefined) => !!p && p.status === 'approved' && programmeIssues(p).length === 0;

/** Days after which an approved programme's terms must be re-checked before its links stay paid. */
export const TERMS_MAX_AGE_DAYS = 365;

/**
 * Problems that stop an approved programme's links being used. An approved programme must name
 * its network, link its public terms, permit the "website" channel and have been checked within
 * TERMS_MAX_AGE_DAYS. Not-approved programmes have no issues: their links are ordinary links.
 */
export function programmeIssues(p: Programme, now: Date = new Date()): string[] {
  if (p.status !== 'approved') return [];
  const issues: string[] = [];
  if (!p.network) issues.push('network not recorded');
  if (!p.termsUrl || !/^https:\/\//.test(p.termsUrl)) issues.push('terms URL missing');
  if (!p.channels.includes('website')) issues.push('terms do not list the website channel');
  const checked = p.lastVerified ? new Date(p.lastVerified) : null;
  if (!checked || Number.isNaN(+checked)) issues.push('never verified');
  else if ((now.getTime() - checked.getTime()) / 86_400_000 > TERMS_MAX_AGE_DAYS) issues.push(`terms last checked over ${TERMS_MAX_AGE_DAYS} days ago`);
  return issues;
}

export interface OutboundLink {
  href: string;
  rel: string;
  /** true = paid/affiliate link, must show a visible label. */
  sponsored: boolean;
  label: string | null;
}

/** How a link should be treated. auto (default): paid when its programme is ready, otherwise plain. */
export type LinkType = 'auto' | 'official' | 'affiliate';

export const SPONSORED_REL = 'sponsored nofollow noopener';
export const PAID_LABEL = 'Ad';

const PARAM_NAME = /^[A-Za-z0-9_-]{1,32}$/;
const PARAM_VALUE = /^[A-Za-z0-9._-]{1,64}$/;

/** Hosts a tracked link for this programme may point at. */
export const trackingHosts = (p: Programme) => [...p.hosts, ...(p.network ? networkHosts[p.network] ?? [] : [])];

/** Apply a programme's tracking details to an official URL. Throws on anything malformed. */
export function trackedUrl(dest: string, p: Programme): string {
  const t = p.tracking;
  if (!t) throw new Error(`Programme "${p.name}" has no tracking details`);
  let out: string;
  if ('param' in t) {
    if (!PARAM_NAME.test(t.param) || !PARAM_VALUE.test(t.value)) throw new Error(`Programme "${p.name}": tracking param/value has unexpected characters`);
    const u = new URL(dest);
    u.searchParams.set(t.param, t.value);
    out = u.toString();
  } else {
    out = t.link.includes('{url}') ? t.link.replace('{url}', encodeURIComponent(dest)) : t.link;
  }
  const c = checkDestination(out, trackingHosts(p));
  if (!c.ok) {
    throw new Error(`Programme "${p.name}": tracking link ${out}: ${c.error}. Add the tracking host to hosts in src/data/affiliate.ts.`);
  }
  return out;
}

/** True when a programme is approved, passes programmeIssues and has tracking details. */
export const isReady = (p: Programme | undefined, now: Date = new Date()): p is Programme =>
  !!p && p.status === 'approved' && !!p.tracking && programmeIssues(p, now).length === 0;

/**
 * Resolve how an outbound product link is rendered. `url` is always the official destination.
 * - auto: paid (tracked, sponsored, labelled) when its programme is ready; otherwise a plain link.
 * - official: always a plain link.
 * - affiliate: must be paid; the build fails if the programme is not ready.
 * Throws (failing the build) when a destination fails validation, or when a programme is approved
 * with tracking details but is not ready (so a broken setup is noticed, not silently unpaid).
 */
export function outbound(url: string, type: LinkType, programmes: Programme[], now: Date = new Date()): OutboundLink {
  const prog = programmeFor(url, programmes);
  const plain = (): OutboundLink => {
    const c = prog ? checkDestination(url, prog.hosts) : checkDestination(url, [safeHost(url)]);
    if (!c.ok) throw new Error(`Outbound link ${url}: ${c.error}`);
    return { href: url, rel: 'noopener', sponsored: false, label: null };
  };
  if (type === 'official') return plain();
  if (prog && prog.status === 'approved' && prog.tracking) {
    const issues = programmeIssues(prog, now);
    if (issues.length) throw new Error(`Affiliate link ${url}: programme "${prog.name}" is not ready: ${issues.join(', ')}`);
  }
  if (type === 'affiliate') {
    if (!prog) throw new Error(`Affiliate link ${url} has no programme in src/data/affiliate.ts`);
    if (prog.status !== 'approved') throw new Error(`Affiliate link ${url}: programme "${prog.name}" is ${prog.status}, not approved`);
    const issues = programmeIssues(prog, now);
    if (issues.length) throw new Error(`Affiliate link ${url}: programme "${prog.name}" is not ready: ${issues.join(', ')}`);
    if (!prog.tracking) {
      // Legacy: the URL itself is already a tracking link.
      const c = checkDestination(url, trackingHosts(prog));
      if (!c.ok) throw new Error(`Affiliate link ${url}: ${c.error}`);
      return { href: url, rel: SPONSORED_REL, sponsored: true, label: PAID_LABEL };
    }
  }
  if (isReady(prog, now)) {
    const c = checkDestination(url, prog.hosts);
    if (!c.ok) throw new Error(`Outbound link ${url}: ${c.error}`);
    return { href: trackedUrl(url, prog), rel: SPONSORED_REL, sponsored: true, label: PAID_LABEL };
  }
  return plain();
}

/** True if any of these links would render as a paid link (used to show the page disclosure). */
export function anyPaid(links: { url: string; type?: LinkType }[], programmes: Programme[], now: Date = new Date()): boolean {
  return links.some((l) => outbound(l.url, l.type ?? 'auto', programmes, now).sponsored);
}

function safeHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/** Hosted checkout providers we allow digital product "Buy" buttons to point at. */
export const checkoutHosts = ['lemonsqueezy.com', 'paddle.com', 'payhip.com', 'gumroad.com', 'buy.stripe.com'];
