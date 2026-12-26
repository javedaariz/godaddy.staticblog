import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeSponsor, sponsorIssues, type Sponsor } from '../src/lib/sponsors.ts';
import { sponsors } from '../src/data/sponsors.ts';

const s: Sponsor = { id: 'acme', name: 'Acme', url: 'https://www.acme.example/uk', headline: 'Payroll', text: 'Run payroll.', cta: 'See Acme', placements: ['comparison'], starts: '2027-02-01', ends: '2027-02-28' };
const on = (iso: string, links: string[] = [], list = [s]) => activeSponsor('comparison', list, links, new Date(iso))?.id ?? null;

test('a sponsor runs from its first day to the end of its last day', () => {
  assert.equal(on('2027-01-31T23:59:59Z'), null);
  assert.equal(on('2027-02-01T00:00:00Z'), 'acme');
  assert.equal(on('2027-02-28T23:59:59Z'), 'acme');
  assert.equal(on('2027-03-01T00:00:00Z'), null);
  assert.equal(activeSponsor('article', [s], [], new Date('2027-02-10')), null);
});

test('a sponsor never appears on a page that compares its own product', () => {
  assert.equal(on('2027-02-10', ['https://acme.example/pricing']), null);
  assert.equal(on('2027-02-10', ['https://shop.acme.example/']), null);
  assert.equal(on('2027-02-10', ['https://notacme.example/']), 'acme');
  const other: Sponsor = { ...s, id: 'beta', url: 'https://beta.example/' };
  assert.equal(on('2027-02-10', ['https://acme.example/'], [s, other]), 'beta');
});

test('malformed sponsors fail the build', () => {
  assert.deepEqual(sponsorIssues(s), []);
  assert.ok(sponsorIssues({ ...s, url: 'http://acme.example' }).length);
  assert.ok(sponsorIssues({ ...s, text: 'x'.repeat(201) }).length);
  assert.ok(sponsorIssues({ ...s, ends: '2027-01-01' }).length);
  assert.throws(() => activeSponsor('article', [{ ...s, url: 'javascript:alert(1)' }]), /acme/);
});

test('every entry in src/data/sponsors.ts is valid', () => {
  for (const x of sponsors) assert.deepEqual(sponsorIssues(x), [], x.id);
});
