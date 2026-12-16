import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { parse } from 'yaml';
import { isLive, isPreviewOnly, canMove, statuses, transitions, reviewDue } from '../src/lib/editorial.ts';
import { reviewScore } from '../src/lib/review-score.ts';
import { categoryCriteria, criteriaFor, reviewCriteria, reviewCategories, total } from '../src/data/scoring.ts';

const now = new Date('2026-12-09T12:00:00Z');

test('only published and needs-update pages are live', () => {
  for (const s of statuses) assert.equal(isLive({ status: s }, { now }), s === 'published' || s === 'needs-update', s);
});

test('missing status means published (old front matter), draft flag always hides', () => {
  assert.equal(isLive({}, { now }), true);
  assert.equal(isLive({ draft: true, status: 'published' }, { now }), false);
});

test('future publish date is not live', () => {
  assert.equal(isLive({ status: 'published', pubDate: new Date('2027-01-01') }, { now }), false);
});

test('preview builds unpublished pages except archived, and marks them', () => {
  assert.equal(isLive({ status: 'brief' }, { now, preview: true }), true);
  assert.equal(isLive({ status: 'archived' }, { now, preview: true }), false);
  assert.equal(isPreviewOnly({ status: 'draft' }, now), true);
  assert.equal(isPreviewOnly({ status: 'published' }, now), false);
});

test('lifecycle cannot skip fact checking', () => {
  assert.equal(canMove('draft', 'published'), false);
  assert.equal(canMove('in-review', 'published'), false);
  assert.equal(canMove('fact-check', 'published'), true);
  for (const s of statuses) for (const t of transitions[s]) assert.ok(statuses.includes(t));
});

test('review due by reviewBy date or age', () => {
  assert.equal(reviewDue({ reviewBy: new Date('2026-12-01') }, now), true);
  assert.equal(reviewDue({ reviewBy: new Date('2027-01-01'), updatedDate: new Date('2020-01-01') }, now), false);
  assert.equal(reviewDue({ updatedDate: new Date('2026-11-01') }, now), false);
  assert.equal(reviewDue({ updatedDate: new Date('2026-01-01') }, now), true);
  assert.equal(reviewDue({}, now), true);
});

test('every category methodology adds up to 100 with unique keys', () => {
  for (const [cat, list] of Object.entries(categoryCriteria)) {
    assert.equal(total(list!), 100, cat);
    assert.equal(new Set(list!.map((c) => c.key)).size, list!.length, cat);
  }
  assert.equal(criteriaFor('other'), reviewCriteria);
});

test('review score only with hands-on evidence and every criterion scored', () => {
  const full = Object.fromEntries(criteriaFor('accounting').map((c) => [c.key, 8]));
  assert.equal(reviewScore('accounting', full, 'hands-on').overall, 8);
  for (const level of ['partial', 'research', 'pending'] as const) assert.equal(reviewScore('accounting', full, level).overall, null);
  const { features, ...missing } = full;
  const r = reviewScore('accounting', missing, 'hands-on');
  assert.equal(r.overall, null);
  assert.match(r.reason!, /bookkeeping and compliance/);
});

test('review score is the weighted average', () => {
  const s = { quality: 10, privacy: 0, value: 10, ease: 10, integrations: 10, support: 10 };
  assert.equal(reviewScore('ai-tools', s, 'hands-on').overall, 7.5);
  assert.equal(reviewScore('ai-tools', { ...s, privacy: Number.NaN }, 'hands-on').overall, null);
});

// Editorial briefs: draft-only planning files, never built.
const dir = 'editorial/briefs';
const briefs = readdirSync(dir).filter((f) => f.endsWith('.md'));
const types = ['review', 'comparison', 'best-of', 'alternatives', 'pricing-guide', 'tutorial', 'case-study', 'developer-tutorial', 'architecture-guide', 'guide', 'tool-landing'];
const fm = (f: string) => parse(readFileSync(`${dir}/${f}`, 'utf8').split('---')[1]);

test('there are at least 60 briefs, 15 of them priority 1, and all are valid', () => {
  assert.ok(briefs.length >= 60, `${briefs.length} briefs`);
  assert.equal(briefs.filter((f) => fm(f).priority === 1).length, 15);
  for (const f of briefs) {
    const b = fm(f);
    assert.ok(b.title && b.question && b.audience, f);
    assert.ok(types.includes(b.type), `${f}: type ${b.type}`);
    assert.equal(b.status, 'brief', f);
    assert.ok([1, 2, 3].includes(b.priority), f);
    assert.match(String(b.targetMonth), /^\d{4}-\d{2}$/, f);
    assert.ok(Array.isArray(b.evidenceNeeded) && b.evidenceNeeded.length > 0, f);
    // Never invent keyword data: either a sourced figure or "not researched".
    assert.ok(b.searchDemand === 'not researched' || /source:/i.test(String(b.searchDemand)), f);
  }
});

test('brief internal links point at pages that exist', () => {
  const exists = (path: string) => {
    const p = path.split('?')[0].replace(/^\/|\/$/g, '');
    const [a, b] = p.split('/');
    if (b && a === 'services') return existsSync(`src/content/services/${b}.md`);
    if (b && existsSync(`src/content/posts/${b}.md`)) return true;
    if (b && existsSync(`src/content/suggestions/${b}.md`)) return true;
    return existsSync(`src/pages/${p}/index.astro`) || existsSync(`src/pages/${p}.astro`);
  };
  for (const f of briefs) for (const l of fm(f).internalLinks ?? []) assert.ok(exists(l), `${f}: ${l}`);
});

test('briefs are not inside src/content, so they can never be built', () => {
  assert.ok(!existsSync('src/content/briefs'));
  assert.ok(reviewCategories.length > 0);
});
