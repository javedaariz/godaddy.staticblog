import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanPage, cleanTag, csvCell, daysBetween, isBot, parseFilters, parsePayload, parseRange, parseUA,
  referrerHost, safeEqual, visitorHash, whereClause,
} from '../analytics-worker/src/lib.ts';
import { analyticsConfig, analyticsEndpoint } from '../src/lib/analytics.ts';

const hosts = ['www.suggestionsblog.co.uk', 'suggestionsblog.co.uk'];
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

test('self-hosted analytics is off unless the endpoint is a clean https origin', () => {
  assert.equal(analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'self' }), null);
  assert.equal(analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'self', PUBLIC_ANALYTICS_ENDPOINT: 'http://stats.example.com' }), null);
  assert.equal(analyticsEndpoint('https://u:p@stats.example.com'), '');
  assert.equal(analyticsEndpoint('https://stats.example.com/collect'), '');
  assert.equal(analyticsEndpoint('https://stats.example.com/?x=1'), '');
  assert.equal(analyticsEndpoint('javascript:alert(1)'), '');
  assert.equal(analyticsEndpoint('http://localhost:8787'), 'http://localhost:8787');
  const c = analyticsConfig({ PUBLIC_ANALYTICS_PROVIDER: 'Self', PUBLIC_ANALYTICS_ENDPOINT: ' https://stats.example.com/ ' })!;
  assert.deepEqual([c.provider, c.src, c.events, c.endpoint], ['self', '', true, 'https://stats.example.com/collect']);
});

test('only the path is kept: no query strings, no foreign hosts, no emails', () => {
  assert.deepEqual(cleanPage('https://www.suggestionsblog.co.uk/mobiles/best/?q=jo%40x.com&utm_source=Newsletter&utm_campaign=dec', hosts), {
    path: '/mobiles/best/', utm: { source: 'newsletter', medium: null, campaign: 'dec' },
  });
  assert.equal(cleanPage('https://evil.example/mobiles/', hosts), null);
  assert.equal(cleanPage('javascript:alert(1)', hosts), null);
  assert.equal(cleanPage('https://suggestionsblog.co.uk/u/jo@x.com/', hosts)!.path, '/(redacted)');
  assert.equal(cleanPage('https://suggestionsblog.co.uk/order/12345678/', hosts)!.path, '/(redacted)');
  assert.equal(cleanPage('https://suggestionsblog.co.uk/' + 'a'.repeat(300), hosts)!.path.length, 200);
  assert.equal(cleanTag('me@example.com'), null);
  assert.equal(cleanTag('x'.repeat(61)), null);
});

test('referrers are reduced to a host name and our own pages count as none', () => {
  assert.equal(referrerHost('https://www.google.co.uk/search?q=private+words', hosts), 'google.co.uk');
  assert.equal(referrerHost('https://www.suggestionsblog.co.uk/cars/', hosts), null);
  assert.equal(referrerHost('android-app://com.slack', hosts), null);
  assert.equal(referrerHost('', hosts), null);
});

test('payloads: page views, allow-listed events only, size limit', () => {
  const pv = parsePayload(JSON.stringify({ u: 'https://www.suggestionsblog.co.uk/find/', r: 'https://bing.com/', w: 390 }), hosts)!;
  assert.deepEqual([pv.name, pv.path, pv.referrer, pv.width], ['pageview', '/find/', 'bing.com', 390]);
  const ev = parsePayload(JSON.stringify({ n: 'affiliate_click', u: 'https://www.suggestionsblog.co.uk/x/', p: { product: 'xero', email: 'a@b.co' } }), hosts)!;
  assert.deepEqual(ev.props, { product: 'xero' });
  assert.equal(parsePayload(JSON.stringify({ n: 'keystroke', u: 'https://www.suggestionsblog.co.uk/' }), hosts), null);
  assert.equal(parsePayload('not json', hosts), null);
  assert.equal(parsePayload('[]', hosts), null);
  assert.equal(parsePayload(JSON.stringify({ u: 'https://www.suggestionsblog.co.uk/', pad: 'x'.repeat(3000) }), hosts), null);
});

test('bots are dropped and user agents become families only', () => {
  assert.equal(isBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), true);
  assert.equal(isBot('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/120.0'), true);
  assert.equal(isBot(''), true);
  assert.equal(isBot(CHROME), false);
  assert.deepEqual(parseUA(CHROME, 1440), { browser: 'Chrome', os: 'Windows', device: 'Desktop' });
  assert.deepEqual(parseUA(IPHONE, 390), { browser: 'Safari', os: 'iOS', device: 'Mobile' });
  assert.equal(parseUA(CHROME.replace('Chrome/131.0.0.0 Safari/537.36', 'Chrome/131.0.0.0 Safari/537.36 Edg/131.0'), 1440).browser, 'Edge');
});

test('visitor hash is one-way, fixed length, and changes with the daily salt', async () => {
  const a = await visitorHash('salt-1', '203.0.113.9', CHROME, hosts[0]);
  const b = await visitorHash('salt-2', '203.0.113.9', CHROME, hosts[0]);
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.notEqual(a, b);
  assert.ok(!a.includes('203'));
  assert.equal(a, await visitorHash('salt-1', '203.0.113.9', CHROME, hosts[0]));
});

test('admin token comparison', () => {
  assert.equal(safeEqual('a'.repeat(32), 'a'.repeat(32)), true);
  assert.equal(safeEqual('a'.repeat(32), 'a'.repeat(31) + 'b'), false);
  assert.equal(safeEqual('abc', 'abcd'), false);
  assert.equal(safeEqual('', ''), true);
});

test('date ranges are validated and capped', () => {
  const now = new Date('2026-12-13T10:00:00Z');
  assert.deepEqual(parseRange(null, null, now), { from: '2026-11-14', to: '2026-12-13' });
  assert.equal(parseRange('2026-12-10', '2026-12-01', now), null);
  assert.equal(parseRange('2024-01-01', '2026-12-01', now), null);
  assert.equal(parseRange("2026-12-01' OR 1=1", '2026-12-02', now), null);
  assert.deepEqual(daysBetween('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
});

test('filters become bound parameters, never SQL', () => {
  const f = parseFilters(new URLSearchParams({ country: 'GB', path: "/x/' OR 1=1 --", referrer: '(none)', evil: 'DROP TABLE events' }));
  assert.deepEqual(Object.keys(f).sort(), ['country', 'path', 'referrer']);
  const w = whereClause({ from: '2026-12-01', to: '2026-12-13' }, f);
  assert.equal(w.sql, 'day BETWEEN ? AND ? AND country = ? AND path = ? AND referrer IS NULL');
  assert.deepEqual(w.args, ['2026-12-01', '2026-12-13', 'GB', "/x/' OR 1=1 --"]);
});

test('CSV export neutralises spreadsheet formulas', () => {
  assert.equal(csvCell('=HYPERLINK("http://x")'), `"'=HYPERLINK(""http://x"")"`);
  assert.equal(csvCell('+44'), `"'+44"`);
  assert.equal(csvCell(null), '""');
  assert.equal(csvCell('/cars/'), '"/cars/"');
});
