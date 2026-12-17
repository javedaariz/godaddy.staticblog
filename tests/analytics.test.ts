import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyticsConfig, sanitiseEvent, events } from '../src/lib/analytics.ts';
import { safeFormAction } from '../src/lib/forms.ts';
import { programmeIssues, outbound, isPaid, type Programme } from '../src/lib/outbound.ts';
import { programmes } from '../src/data/affiliate.ts';
import { validateEnquiry, MIN_FILL_MS } from '../src/lib/enquiry.ts';

test('analytics is off unless fully and validly configured', () => {
  assert.equal(analyticsConfig({}), null);
  assert.equal(analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'plausible' }), null);
  assert.equal(analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'plausible', PUBLIC_PLAUSIBLE_DOMAIN: 'not a domain' }), null);
  assert.equal(analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'plausible', PUBLIC_PLAUSIBLE_DOMAIN: 'suggestionsblog.co.uk', PUBLIC_PLAUSIBLE_SRC: 'http://insecure.example/js' }), null);
  assert.equal(analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'cloudflare', PUBLIC_CF_BEACON_TOKEN: 'short' }), null);
  assert.equal(analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'google', PUBLIC_PLAUSIBLE_DOMAIN: 'suggestionsblog.co.uk' }), null);
});

test('plausible and cloudflare configurations', () => {
  const p = analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'Plausible', PUBLIC_PLAUSIBLE_DOMAIN: 'suggestionsblog.co.uk' })!;
  assert.equal(p.src, 'https://plausible.io/js/script.js');
  assert.deepEqual(p.attrs, { 'data-domain': 'suggestionsblog.co.uk' });
  assert.equal(p.events, true);
  const c = analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'cloudflare', PUBLIC_CF_BEACON_TOKEN: 'a'.repeat(32) })!;
  assert.equal(c.events, false);
  assert.equal(JSON.parse(c.attrs['data-cf-beacon']).token, 'a'.repeat(32));
});

test('only allow-listed events are sent', () => {
  assert.equal(sanitiseEvent('page_scrolled'), null);
  assert.equal(sanitiseEvent('__proto__'), null);
  assert.equal(sanitiseEvent('toString'), null);
  assert.deepEqual(sanitiseEvent('checkout_started', { product: 'uk-it-contractor-toolkit' }), { name: 'checkout_started', props: { product: 'uk-it-contractor-toolkit' } });
});

test('properties are limited to the allow-list and to short plain values', () => {
  const e = sanitiseEvent('enquiry_submitted', { service: 'architecture-review', email: 'a@b.co', name: 'Jo' })!;
  assert.deepEqual(e.props, { service: 'architecture-review' });
  assert.deepEqual(sanitiseEvent('enquiry_submitted', { service: 'me@example.com' })!.props, {});
  assert.deepEqual(sanitiseEvent('finder_completed', { niche: 'software', job: 'free text with spaces' })!.props, { niche: 'software' });
  assert.deepEqual(sanitiseEvent('finder_completed', { results: 3.6 })!.props, { results: '4' });
  assert.deepEqual(sanitiseEvent('affiliate_click', { product: 'x'.repeat(81) })!.props, {});
});

test('no event can carry personal data fields', () => {
  for (const [name, props] of Object.entries(events)) for (const p of props) assert.ok(!/email|name|phone|address|ip|budget|salary|message/i.test(p), `${name}.${p}`);
});

test('form endpoints must be plain https', () => {
  assert.equal(safeFormAction(''), '');
  assert.equal(safeFormAction(undefined), '');
  assert.equal(safeFormAction('http://formspree.io/f/abc'), '');
  assert.equal(safeFormAction('https://user:pass@formspree.io/f/abc'), '');
  assert.equal(safeFormAction('https://localhost/f'), '');
  assert.equal(safeFormAction('javascript:alert(1)'), '');
  assert.equal(safeFormAction(' https://formspree.io/f/abc '), 'https://formspree.io/f/abc');
});

const base: Programme = { id: 't', name: 'T', network: 'Awin', status: 'approved', channels: ['website'], hosts: ['t.example', 'awin1.com'], termsUrl: 'https://t.example/terms', lastVerified: '2026-12-01', products: [] };
const now = new Date('2026-12-09');

test('approved programmes need network, terms, website channel and a recent check', () => {
  assert.deepEqual(programmeIssues(base, now), []);
  assert.match(programmeIssues({ ...base, network: null }, now).join(), /network/);
  assert.match(programmeIssues({ ...base, termsUrl: null }, now).join(), /terms URL/);
  assert.match(programmeIssues({ ...base, channels: ['email'] }, now).join(), /website channel/);
  assert.match(programmeIssues({ ...base, lastVerified: null }, now).join(), /never verified/);
  assert.match(programmeIssues({ ...base, lastVerified: '2025-01-01' }, now).join(), /over 365 days/);
  assert.deepEqual(programmeIssues({ ...base, status: 'applied', network: null }, now), []);
});

test('an approved but incomplete programme cannot produce paid links', () => {
  const p = { ...base, lastVerified: null };
  assert.equal(isPaid(p), false);
  assert.throws(() => outbound('https://t.example/x', 'affiliate', [p]), /not ready/);
});

test('every programme in the registry is consistent', () => {
  const ids = new Set<string>();
  for (const p of programmes) {
    assert.ok(!ids.has(p.id), `duplicate ${p.id}`); ids.add(p.id);
    assert.deepEqual(programmeIssues(p), [], p.id);
    assert.ok(p.hosts.length > 0, p.id);
  }
});

const valid = { name: 'Sam Smith', email: 'sam@example.co.uk', service: 'architecture-review', budget: 'not-sure', description: 'We need a review of our current system design.' };

test('enquiries submitted too fast are treated as spam', () => {
  assert.equal(validateEnquiry(valid, ['architecture-review'], { elapsedMs: 800 }).spam, true);
  assert.equal(validateEnquiry(valid, ['architecture-review'], { elapsedMs: MIN_FILL_MS + 1 }).ok, true);
  assert.equal(validateEnquiry(valid, ['architecture-review']).ok, true);
});

test('enquiries with many links are refused', () => {
  const r = validateEnquiry({ ...valid, description: 'see https://a.example https://b.example https://c.example https://d.example' }, ['architecture-review'], { elapsedMs: 10000 });
  assert.equal(r.ok, false);
  assert.match(r.errors.description!, /no more than 3 links/);
});

test('Inclusive Inventions funnel events keep only short slugs', () => {
  assert.deepEqual(sanitiseEvent('assessment_completed', { tool: 'ai-readiness', band: 'ready', recommended: 'business-automation-starter', email: 'x@y.z' }), { name: 'assessment_completed', props: { tool: 'ai-readiness', band: 'ready', recommended: 'business-automation-starter' } });
  assert.deepEqual(sanitiseEvent('assessment_started', { tool: 'ai-readiness' })!.props, { tool: 'ai-readiness' });
  assert.deepEqual(sanitiseEvent('cta_click', { cta: 'hero-book', placement: 'home', note: 'free text here' })!.props, { cta: 'hero-book', placement: 'home' });
});
