// Outbound and affiliate link rules. Pure functions, tested in tests/outbound.test.ts.
//
// - Every outbound commercial link must be https and point at a host we have allow-listed
//   for that provider. No user-supplied URLs, no redirect parameters: there is no open redirect.
// - A link is only treated as an affiliate (paid) link when its programme is approved and
//   active. Then it gets rel="sponsored" and a visible label. Otherwise it is an ordinary link.
// - Nothing here knows about commission. Affiliate data must never be imported by the
//   ranking or pricing code (src/lib/pricing.ts, src/lib/software-finder.ts); a test checks this.

export type ProgrammeStatus = 'not-applied' | 'applied' | 'approved' | 'rejected' | 'inactive';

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

/**
 * Resolve how an outbound product link is rendered.
 * Throws (failing the build) when a link is marked affiliate but its programme is not approved,
 * or when the destination fails validation.
 */
export function outbound(url: string, type: 'official' | 'affiliate', programmes: Programme[]): OutboundLink {
  const prog = programmeFor(url, programmes);
  if (type === 'affiliate') {
    if (!prog) throw new Error(`Affiliate link ${url} has no programme in src/data/affiliate.ts`);
    if (prog.status !== 'approved') throw new Error(`Affiliate link ${url}: programme "${prog.name}" is ${prog.status}, not approved`);
    const issues = programmeIssues(prog);
    if (issues.length) throw new Error(`Affiliate link ${url}: programme "${prog.name}" is not ready: ${issues.join(', ')}`);
    const c = checkDestination(url, prog.hosts);
    if (!c.ok) throw new Error(`Affiliate link ${url}: ${c.error}`);
    return { href: url, rel: 'sponsored noopener', sponsored: true, label: 'Affiliate link' };
  }
  const c = prog ? checkDestination(url, prog.hosts) : checkDestination(url, [safeHost(url)]);
  if (!c.ok) throw new Error(`Outbound link ${url}: ${c.error}`);
  return { href: url, rel: 'noopener', sponsored: false, label: null };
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
