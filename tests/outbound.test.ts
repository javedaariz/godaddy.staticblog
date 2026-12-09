import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { outbound, checkDestination, hostAllowed, programmeFor, checkoutHosts, type Programme } from '../src/lib/outbound.ts';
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
  assert.equal(l.label, 'Affiliate link');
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
  for (const f of ['../src/lib/pricing.ts', '../src/lib/software-finder.ts', '../src/data/scoring.ts', '../src/data/software-plans.ts', '../src/data/products.ts', '../src/data/finder-plans.ts', '../src/lib/roi.ts']) {
    // Code only: comments may explain the rule.
    const code = readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    assert.doesNotMatch(code, /affiliate|outbound/i, `${f} must not reference affiliate data`);
  }
});

test('checkout hosts are https-only hosted providers', () => {
  assert.equal(checkDestination('https://store.lemonsqueezy.com/checkout/buy/x', checkoutHosts).ok, true);
  assert.equal(checkDestination('https://evil.example/checkout', checkoutHosts).ok, false);
});
