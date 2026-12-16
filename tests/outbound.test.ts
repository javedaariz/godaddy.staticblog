import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { outbound, checkDestination, hostAllowed, programmeFor, checkoutHosts, trackedUrl, anyPaid, isReady, type Programme } from '../src/lib/outbound.ts';
import { productLinks } from '../src/data/product-links.ts';
import { programmes } from '../src/data/affiliate.ts';

const approved: Programme = { id: 'acme', name: 'Acme', network: 'Direct', status: 'approved', channels: ['website'], hosts: ['acme.example', 'track.network.example'], termsUrl: 'https://acme.example/terms', lastVerified: '2026-12-09', products: ['acme'] };
const pending: Programme = { ...approved, id: 'beta', name: 'Beta', status: 'applied', hosts: ['beta.example'] };

test('host matching allows exact host and subdomains only', () => {
  assert.equal(hostAllowed('acme.example', ['acme.example']), true);
  assert.equal(hostAllowed('www.acme.example', ['acme.example']), true);
  assert.equal(hostAllowed('evilacme.example', ['acme.example']), false);
  assert.equal(hostAllowed('acme.example.evil.test', ['acme.example']), false);
});

test('destination validation rejects non-https, credentials, bad URLs and unknown hosts', () => {
  assert.equal(checkDestination('https://acme.example/p', ['acme.example']).ok, true);
  assert.equal(checkDestination('http://acme.example/p', ['acme.example']).ok, false);
  assert.equal(checkDestination('javascript:alert(1)', ['acme.example']).ok, false);
  assert.equal(checkDestination('https://user:pw@acme.example/', ['acme.example']).ok, false);
  assert.equal(checkDestination('not a url', ['acme.example']).ok, false);
  assert.equal(checkDestination('https://other.example/', ['acme.example']).ok, false);
});

test('approved programme link is sponsored and labelled', () => {
  const l = outbound('https://track.network.example/c?id=1', 'affiliate', [approved]);
  assert.equal(l.sponsored, true);
  assert.match(l.rel, /sponsored/);
  assert.match(l.rel, /nofollow/);
  assert.equal(l.label, 'Ad');
});

test('affiliate link without an approved programme fails the build', () => {
  assert.throws(() => outbound('https://beta.example/x', 'affiliate', [pending]), /not approved/);
  assert.throws(() => outbound('https://unknown.example/x', 'affiliate', [approved]), /no programme/);
});

test('official link is not marked sponsored and has no label', () => {
  const l = outbound('https://beta.example/pricing', 'official', [pending]);
  assert.equal(l.sponsored, false);
  assert.doesNotMatch(l.rel, /sponsored/);
  assert.equal(l.label, null);
  assert.throws(() => outbound('http://beta.example/pricing', 'official', [pending]));
});

test('programmeFor finds the programme by host', () => {
  assert.equal(programmeFor('https://www.acme.example/', [approved, pending])?.id, 'acme');
  assert.equal(programmeFor('https://nobody.example/', [approved, pending]), undefined);
});

test('registry: no fake approvals and every entry is well formed', () => {
  for (const p of programmes) {
    assert.ok(p.hosts.length > 0, `${p.id} has hosts`);
    if (p.status === 'approved') {
      assert.ok(p.network && p.termsUrl && p.lastVerified, `${p.id}: approved programmes need network, terms and verification date`);
    }
  }
  assert.equal(new Set(programmes.map((p) => p.id)).size, programmes.length, 'unique ids');
});

test('registry never stores commission data', () => {
  const src = readFileSync(new URL('../src/data/affiliate.ts', import.meta.url), 'utf8').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
  assert.doesNotMatch(src, /commission|payout|cpa|revshare/i);
});

test('ranking and pricing code cannot see affiliate data', () => {
  for (const f of ['../src/lib/pricing.ts', '../src/lib/software-finder.ts', '../src/data/scoring.ts', '../src/data/software-plans.ts', '../src/data/products.ts', '../src/data/finder-plans.ts', '../src/lib/roi.ts', '../src/lib/ai-api-cost.ts', '../src/lib/assessment.ts']) {
    // Code only: comments may explain the rule.
    const code = readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    assert.doesNotMatch(code, /affiliate|outbound/i, `${f} must not reference affiliate data`);
  }
});

test('checkout hosts are https-only hosted providers', () => {
  assert.equal(checkDestination('https://store.lemonsqueezy.com/checkout/buy/x', checkoutHosts).ok, true);
  assert.equal(checkDestination('https://evil.example/checkout', checkoutHosts).ok, false);
});

// ---------- Central tracking config ----------
const now = new Date('2026-12-10');
const ready: Programme = { ...approved, id: 'ready', hosts: ['shop.example'], network: 'Awin', tracking: { link: 'https://www.awin1.com/cread.php?awinmid=1&awinaffid=2&ued={url}' } };
const tagged: Programme = { ...approved, id: 'tagged', hosts: ['amazon.co.uk'], network: 'Amazon Associates', tracking: { param: 'tag', value: 'mytag-21' } };
const notYet: Programme = { ...ready, id: 'notyet', hosts: ['plain.example'], status: 'not-applied' };

test('auto links stay plain until the programme is approved with tracking details', () => {
  const l = outbound('https://plain.example/p', 'auto', [notYet], now);
  assert.equal(l.href, 'https://plain.example/p');
  assert.equal(l.sponsored, false);
  assert.equal(l.rel, 'noopener');
  assert.equal(l.label, null);
  const noTracking = { ...ready, tracking: null };
  assert.equal(outbound('https://shop.example/p', 'auto', [noTracking], now).sponsored, false);
});

test('auto links become sponsored, nofollow and labelled "Ad" once ready', () => {
  const l = outbound('https://shop.example/p?x=1', 'auto', [ready], now);
  assert.equal(l.sponsored, true);
  assert.equal(l.rel, 'sponsored nofollow noopener');
  assert.equal(l.label, 'Ad');
  assert.equal(l.href, 'https://www.awin1.com/cread.php?awinmid=1&awinaffid=2&ued=' + encodeURIComponent('https://shop.example/p?x=1'));
});

test('param tracking appends the tag to the official URL', () => {
  const l = outbound('https://www.amazon.co.uk/s?k=Pixel+10a', 'auto', [tagged], now);
  assert.equal(l.href, 'https://www.amazon.co.uk/s?k=Pixel+10a&tag=mytag-21');
  assert.throws(() => trackedUrl('https://www.amazon.co.uk/', { ...tagged, tracking: { param: 'tag', value: 'x"><script>' } }), /unexpected characters/);
});

test('official links are never paid, even when the programme is ready', () => {
  assert.equal(outbound('https://shop.example/p', 'official', [ready], now).sponsored, false);
});

test('a tracking link on an unknown host fails the build', () => {
  const bad = { ...ready, tracking: { link: 'https://evil.example/r?to={url}' } };
  assert.throws(() => outbound('https://shop.example/p', 'auto', [bad], now), /not allow-listed/);
  const http = { ...ready, tracking: { link: 'http://www.awin1.com/cread.php' } };
  assert.throws(() => outbound('https://shop.example/p', 'auto', [http], now), /https/);
});

test('approved with tracking but incomplete or stale fails the build instead of going quiet', () => {
  assert.throws(() => outbound('https://shop.example/p', 'auto', [{ ...ready, lastVerified: null }], now), /not ready/);
  assert.throws(() => outbound('https://shop.example/p', 'auto', [{ ...ready, lastVerified: '2025-01-01' }], now), /not ready/);
  assert.equal(isReady({ ...ready, lastVerified: null }, now), false);
});

test('anyPaid drives the page disclosure', () => {
  assert.equal(anyPaid([{ url: 'https://plain.example/p' }], [notYet, ready], now), false);
  assert.equal(anyPaid([{ url: 'https://plain.example/p' }, { url: 'https://shop.example/p' }], [notYet, ready], now), true);
});

test('registry: no invented tracking IDs, every product link is valid today', () => {
  for (const p of programmes) {
    if (p.tracking) assert.equal(p.status, 'approved', `${p.id}: tracking details only once approved`);
    if (p.joinUrl) assert.match(p.joinUrl, /^https:\/\//);
  }
  for (const [id, l] of Object.entries(productLinks)) {
    for (const u of [l.url, ...(l.extra ?? []).map((e) => e.url)]) {
      assert.doesNotThrow(() => outbound(u, 'auto', programmes), `${id}: ${u}`);
    }
  }
});
