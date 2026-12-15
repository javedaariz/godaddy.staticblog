// Pure logic for the leads worker: parsing, validation, CORS, status rules, rate-limit keys.
// Validation reuses the site's own enquiry rules (src/lib/enquiry.ts) so the browser and the
// server agree, and the server never trusts the browser's check.
import { validateEnquiry, type Enquiry } from '../../src/lib/enquiry.ts';

export const STATUSES = ['new', 'qualified', 'contacted', 'consultation-scheduled', 'proposal-sent', 'won', 'lost'] as const;
export type Status = (typeof STATUSES)[number];
export const isStatus = (s: unknown): s is Status => typeof s === 'string' && (STATUSES as readonly string[]).includes(s);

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
