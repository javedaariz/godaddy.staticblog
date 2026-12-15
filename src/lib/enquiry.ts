// Consulting enquiry validation. Pure, shared by the browser form and tests/enquiry.test.ts.
// The form posts to a hosted form service; this is the first line of validation and spam
// filtering, not the only one (the service validates and filters again).

export const budgetRanges: Record<string, string> = {
  'under-500': 'Under £500',
  '500-2000': '£500 to £2,000',
  '2000-10000': '£2,000 to £10,000',
  'over-10000': 'Over £10,000',
  'not-sure': 'Not sure yet',
};

export const timelines: Record<string, string> = {
  asap: 'As soon as possible',
  '1-3-months': 'In 1 to 3 months',
  '3-6-months': 'In 3 to 6 months',
  exploring: 'Just exploring',
};

export const contactMethods: Record<string, string> = {
  email: 'Email',
  phone: 'Phone call',
  video: 'Video call',
};

export interface Enquiry {
  name: string;
  email: string;
  company?: string;
  service: string;
  budget: string;
  description: string;
  /** Optional: when the work should start (key of `timelines`). */
  timeline?: string;
  /** Optional: how to get in touch (key of `contactMethods`). */
  contact?: string;
  /** Honeypot field: hidden from people, often filled by bots. */
  website?: string;
}

export interface EnquiryResult {
  ok: boolean;
  /** Probable bot submission: drop silently. */
  spam: boolean;
  errors: Partial<Record<keyof Enquiry, string>>;
}

export const LIMITS = { name: 100, company: 120, descriptionMin: 20, descriptionMax: 2000, links: 3 } as const;

/** Forms completed faster than this are almost always bots. */
export const MIN_FILL_MS = 3000;

// Things that look like credentials or keys. We ask people to remove them rather than send them.
const SECRET_PATTERNS: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/, // AWS access key id
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/, // GitHub tokens
  /\bsk-[A-Za-z0-9_-]{20,}\b/, // common API secret key prefix
  /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/, // Slack tokens
  /\b(password|passwd|pwd)\s*[:=]\s*\S+/i,
  /\b(AccountKey|SharedAccessKey|Password)=[^;\s]+/i, // connection strings
];

export function looksLikeSecret(text: string): boolean {
  return SECRET_PATTERNS.some((r) => r.test(text));
}

// Deliberately simple: one @, a dot in the domain, no spaces. The service confirms deliverability.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEnquiry(e: Enquiry, services: string[], opts: { elapsedMs?: number } = {}): EnquiryResult {
  const errors: EnquiryResult['errors'] = {};
  // Honeypot filled, or submitted faster than a person could type: treat as a bot.
  const tooFast = typeof opts.elapsedMs === 'number' && opts.elapsedMs >= 0 && opts.elapsedMs < MIN_FILL_MS;
  const spam = !!(e.website && e.website.trim()) || tooFast;
  const name = (e.name ?? '').trim();
  const email = (e.email ?? '').trim();
  const company = (e.company ?? '').trim();
  const description = (e.description ?? '').trim();

  if (name.length < 2) errors.name = 'Enter your name.';
  else if (name.length > LIMITS.name) errors.name = `Keep your name under ${LIMITS.name} characters.`;

  if (!email) errors.email = 'Enter your email address.';
  else if (email.length > 254 || !EMAIL.test(email)) errors.email = 'Enter a valid email address, like name@company.co.uk.';

  if (company.length > LIMITS.company) errors.company = `Keep the company name under ${LIMITS.company} characters.`;

  if (!services.includes(e.service)) errors.service = 'Choose the service you are interested in.';
  if (!(e.budget in budgetRanges)) errors.budget = 'Choose a budget range.';

  if (description.length < LIMITS.descriptionMin) errors.description = `Tell us a little more (at least ${LIMITS.descriptionMin} characters).`;
  else if (description.length > LIMITS.descriptionMax) errors.description = `Keep it under ${LIMITS.descriptionMax} characters. We can go into detail on a call.`;
  else if ((description.match(/https?:\/\//gi) ?? []).length > LIMITS.links) errors.description = `Please include no more than ${LIMITS.links} links.`;
  else if (looksLikeSecret(description)) errors.description = 'This looks like it contains a password, key or connection string. Please remove it: never send credentials through this form.';

  if (e.timeline && !(e.timeline in timelines)) errors.timeline = 'Choose a timeline from the list.';
  if (e.contact && !(e.contact in contactMethods)) errors.contact = 'Choose a contact method from the list.';

  return { ok: !spam && Object.keys(errors).length === 0, spam, errors };
}
