// Pure logic for the leads worker: parsing, validation, CORS, status rules, rate-limit keys.
// Validation reuses the site's own enquiry rules (src/lib/enquiry.ts) so the browser and the
// server agree, and the server never trusts the browser's check.
import { validateEnquiry, type Enquiry } from '../../src/lib/enquiry.ts';

// Sales pipeline, in order. 'consultation-scheduled' (used before December 2026) is read as
// 'discovery-scheduled' so older rows still show in the right column.
export const STATUSES = ['new', 'contacted', 'qualified', 'discovery-scheduled', 'discovery-completed', 'proposal-preparation', 'proposal-sent', 'negotiation', 'won', 'lost', 'deferred'] as const;
export type Status = (typeof STATUSES)[number];
export const isStatus = (s: unknown): s is Status => typeof s === 'string' && (STATUSES as readonly string[]).includes(s);
const LEGACY_STATUS: Record<string, Status> = { 'consultation-scheduled': 'discovery-scheduled' };
export const normaliseStatus = (s: string): Status => (isStatus(s) ? s : LEGACY_STATUS[s] ?? 'new');
/** Statuses that mean we have been in touch, so retention runs from the latest contact. */
export const isContactStatus = (s: Status) => s !== 'new' && s !== 'qualified';

export const NOTE_KINDS = ['note', 'email', 'call', 'meeting'] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];
export interface Note { id: number; lead_id: string; ts: string; kind: NoteKind; text: string }
export interface FollowUp { lead_id: string; owner: string | null; next_action: string | null; next_action_due: string | null; duplicate_of: string | null }

export interface Lead {
  id: string;
  created: string;
  site: string;
  page: string | null;
  name: string;
  email: string;
  company: string | null;
  service: string;
  budget: string;
  timeline: string | null;
  contact_method: string | null;
  description: string;
  marketing_consent: 0 | 1;
  status: Status;
  updated: string;
  last_contact: string | null;
}

export const MAX_BODY_BYTES = 16_384;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function parseList(v: string | undefined): string[] {
  return (v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}

/** CORS headers for an allowed origin, or null when the origin is not allowed. */
export function corsFor(origin: string | null, allowed: string[]): Record<string, string> | null {
  if (!origin || !allowed.includes(origin.toLowerCase())) return null;
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}

/** Flattens a submitted form (FormData or JSON object) to trimmed strings. Unknown keys are dropped. */
const FIELDS = ['name', 'email', 'company', 'service', 'budget', 'description', 'timeline', 'contact', 'website', 'marketing', 'page', 'elapsed', 'cf-turnstile-response'] as const;
export type Fields = Partial<Record<(typeof FIELDS)[number], string>>;
export function pickFields(entries: Iterable<[string, unknown]>): Fields {
  const out: Fields = {};
  for (const [k, v] of entries) if ((FIELDS as readonly string[]).includes(k) && typeof v === 'string') out[k as keyof Fields] = v.slice(0, 4000);
  return out;
}

export type Check = { ok: true; lead: Omit<Lead, 'id' | 'created' | 'updated' | 'status' | 'last_contact' | 'site'> } | { ok: false; spam: boolean; errors: Record<string, string> };

/** Server-side validation. `services` empty = accept any slug-shaped service (the corporate site has its own list). */
export function checkLead(f: Fields, services: string[]): Check {
  const svc = (f.service ?? '').trim();
  const allowed = services.length ? services : SLUG.test(svc) && svc.length <= 60 ? [svc] : [];
  const elapsed = f.elapsed !== undefined && /^\d{1,9}$/.test(f.elapsed) ? Number(f.elapsed) : undefined;
  const r = validateEnquiry(f as Enquiry, allowed, { elapsedMs: elapsed });
  if (!r.ok) return { ok: false, spam: r.spam, errors: r.errors as Record<string, string> };
  const page = cleanPage(f.page);
  return {
    ok: true,
    lead: {
      page,
      name: f.name!.trim(),
      email: f.email!.trim().toLowerCase(),
      company: f.company?.trim() || null,
      service: svc,
      budget: f.budget!,
      timeline: f.timeline || null,
      contact_method: f.contact || null,
      description: f.description!.trim(),
      marketing_consent: f.marketing === 'yes' ? 1 : 0,
    },
  };
}

/** Path only, no query or fragment, max 200 chars; anything odd becomes null. */
export function cleanPage(v: string | undefined): string | null {
  if (!v) return null;
  try {
    const u = new URL(v, 'https://x.invalid');
    return /^\/[\w\-./]*$/.test(u.pathname) ? u.pathname.slice(0, 200) : null;
  } catch {
    return null;
  }
}

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const hourOf = (d: Date) => d.toISOString().slice(0, 13);
export const dayOf = (d: Date) => d.toISOString().slice(0, 10);

/** Constant-time comparison for the admin token. */
export function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** Bearer token from an Authorization header. */
export const bearer = (h: string | null) => (h && /^Bearer [\x21-\x7e]{1,512}$/.test(h) ? h.slice(7) : null);

/** CSV cell that cannot be read as a spreadsheet formula. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** "business-automation-starter" -> "Business automation starter". */
export const humanise = (slug: string) => (slug.charAt(0).toUpperCase() + slug.slice(1)).replace(/-/g, ' ');

/** Removes line breaks and control characters so a value is safe in an email header. */
export const headerSafe = (v: string, max = 150) => v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;
export const isEmail = (v: unknown): v is string => typeof v === 'string' && v.length <= 254 && EMAIL_RE.test(v.trim());

export interface OutgoingEmail { to: string; from: { email: string; name: string }; replyTo: { email: string; name: string }; subject: string; text: string }

const labels: Record<string, Record<string, string>> = {
  budget: { 'under-500': 'Under £500', '500-2000': '£500 to £2,000', '2000-10000': '£2,000 to £10,000', 'over-10000': 'Over £10,000', 'not-sure': 'Not sure yet' },
  timeline: { asap: 'As soon as possible', '1-3-months': 'In 1 to 3 months', '3-6-months': 'In 3 to 6 months', exploring: 'Just exploring' },
  contact: { email: 'Email', phone: 'Phone call', video: 'Video call' },
};

/**
 * The "new enquiry" email to the business owner. Reply-To is the enquirer, so pressing Reply in
 * any mail app answers them directly. Returns null when notification email is not configured.
 */
export function buildNotification(lead: Lead, opts: { to?: string; from?: string; panelUrl: string; duplicateOf?: { id: string; created: string } | null }): OutgoingEmail | null {
  if (!isEmail(opts.to) || !isEmail(opts.from)) return null;
  const who = headerSafe(lead.name, 80);
  const topic = humanise(lead.service);
  const subject = headerSafe(`New enquiry: ${topic} from ${who}${lead.company ? ` (${lead.company})` : ''}`, 200);
  const row = (k: string, v: string | null | undefined) => (v ? `${k.padEnd(16)}${v}` : null);
  const text = [
    `A new enquiry arrived on ${lead.site} at ${lead.created.replace('T', ' ').slice(0, 16)} UTC.`,
    opts.duplicateOf ? `\nPOSSIBLE DUPLICATE: the same email address sent an enquiry on ${opts.duplicateOf.created.slice(0, 10)}.` : null,
    '',
    row('Name', lead.name),
    row('Email', lead.email),
    row('Company', lead.company),
    row('Topic', topic),
    row('Budget', labels.budget[lead.budget] ?? lead.budget),
    row('Timeline', lead.timeline ? labels.timeline[lead.timeline] ?? lead.timeline : null),
    row('Prefers', lead.contact_method ? labels.contact[lead.contact_method] ?? lead.contact_method : 'Email'),
    row('Sent from page', lead.page),
    row('Newsletter', lead.marketing_consent ? 'Yes, opted in' : 'No'),
    '',
    'Message:',
    lead.description,
    '',
    '----',
    `Reply to this email to answer ${who} directly.`,
    `Open the leads panel to update the status, add notes or set a follow-up: ${opts.panelUrl}`,
    `Lead ID: ${lead.id}`,
  ].filter((l) => l !== null).join('\n');
  return { to: opts.to!.trim(), from: { email: opts.from!.trim(), name: 'Website enquiries' }, replyTo: { email: lead.email, name: who || lead.email }, subject, text };
}
