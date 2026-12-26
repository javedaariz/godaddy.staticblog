import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adsConfig, adsTxt, relaxCspForAds, relaxPage } from '../src/lib/ads.ts';

const full = { PUBLIC_ADSENSE_CLIENT: 'ca-pub-1234567890123456', PUBLIC_ADSENSE_SLOT_ARTICLE: '1234567890', PUBLIC_ADS_CONSENT_READY: 'true' };

test('adverts stay off until publisher id, ad unit and consent message are all set', () => {
  assert.equal(adsConfig({}).live, false);
  assert.equal(adsConfig(full).live, true);
  for (const k of Object.keys(full)) assert.equal(adsConfig({ ...full, [k]: '' }).live, false, k);
  assert.equal(adsConfig({ ...full, PUBLIC_ADS_CONSENT_READY: 'yes' }).live, false);
});

test('malformed ids are ignored, and pub- ids are normalised', () => {
  assert.equal(adsConfig({ ...full, PUBLIC_ADSENSE_CLIENT: 'ca-pub-12"><script>' }).client, '');
  assert.deepEqual(adsConfig({ ...full, PUBLIC_ADSENSE_SLOT_ARTICLE: 'abc' }).slots, {});
  assert.equal(adsConfig({ PUBLIC_ADSENSE_CLIENT: 'pub-1234567890123456' }).client, 'ca-pub-1234567890123456');
});

test('ads.txt uses the pub- form and exists only with a publisher id', () => {
  assert.equal(adsTxt(adsConfig(full)), 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
  assert.equal(adsTxt(adsConfig({})), null);
});

test('only pages with an ad unit get the wider policy, and the core protections stay', () => {
  const policy = "default-src 'self';object-src 'none';base-uri 'self';form-action 'self' https:; script-src 'self' 'sha256-abc='; style-src 'self' 'sha256-def='";
  const meta = `<meta http-equiv="content-security-policy" content="${policy}">`;
  assert.equal(relaxPage(`<head>${meta}</head>`), null);
  assert.throws(() => relaxPage('<ins data-ad-client="x"></ins>'), /no Content Security Policy/);
  const out = relaxPage(`<head>${meta}</head><ins data-ad-client="x"></ins>`)!;
  assert.match(out, /object-src 'none'/);
  assert.match(out, /base-uri 'self'/);
  // A hash would make browsers ignore 'unsafe-inline', so none may be left.
  assert.doesNotMatch(relaxCspForAds(policy), /sha256/);
});
