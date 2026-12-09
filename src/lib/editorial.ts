// Editorial lifecycle. Pure functions, tested in tests/editorial.test.ts.
//
// brief -> draft -> in-review -> fact-check -> published -> needs-update -> published ...
//                                                       \-> archived
// Only 'published' and 'needs-update' pages are built. 'needs-update' stays live with a
// notice while it is re-checked. Everything else never reaches the live site.

export const statuses = ['brief', 'draft', 'in-review', 'fact-check', 'published', 'needs-update', 'archived'] as const;
export type Status = (typeof statuses)[number];

export const statusLabels: Record<Status, string> = {
  brief: 'Brief',
  draft: 'Draft',
  'in-review': 'In editorial review',
  'fact-check': 'Fact check',
  published: 'Published',
  'needs-update': 'Needs update',
  archived: 'Archived',
};

/** Allowed moves between stages. Used by the docs and the tests; the build only checks `isLive`. */
export const transitions: Record<Status, Status[]> = {
  brief: ['draft', 'archived'],
  draft: ['in-review', 'archived'],
  'in-review': ['draft', 'fact-check'],
  'fact-check': ['draft', 'published'],
  published: ['needs-update', 'archived'],
  'needs-update': ['published', 'archived'],
  archived: ['draft'],
};

export const canMove = (from: Status, to: Status) => transitions[from].includes(to);

export interface Lifecycle {
  status?: Status;
  /** Legacy flag kept for old front matter. true always hides the page. */
  draft?: boolean;
  pubDate?: Date;
}

/**
 * Whether a page is built. `preview` (local only, never set in CI) also builds unpublished
 * pages so editors can see them; those pages are noindex and carry a banner.
 */
export function isLive(d: Lifecycle, opts: { now?: Date; preview?: boolean } = {}): boolean {
  if (opts.preview) return d.status !== 'archived';
  if (d.draft) return false;
  const status = d.status ?? 'published';
  if (status !== 'published' && status !== 'needs-update') return false;
  const now = opts.now ?? new Date();
  return !d.pubDate || d.pubDate.getTime() <= now.getTime();
}

/** True when the page would only be built because of preview mode. */
export const isPreviewOnly = (d: Lifecycle, now?: Date) => !isLive(d, { now }) && isLive(d, { now, preview: true });

/** Days between two dates, rounded down. */
export const daysBetween = (a: Date, b: Date) => Math.floor((b.getTime() - a.getTime()) / 86_400_000);

/** Pages are due a review when `reviewBy` has passed, or when not updated for `maxDays`. */
export function reviewDue(d: { updatedDate?: Date; reviewBy?: Date }, now: Date, maxDays = 180): boolean {
  if (d.reviewBy) return d.reviewBy.getTime() <= now.getTime();
  if (!d.updatedDate) return true;
  return daysBetween(d.updatedDate, now) > maxDays;
}
