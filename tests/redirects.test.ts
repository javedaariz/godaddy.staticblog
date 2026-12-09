import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redirects, extraServerRedirects } from '../src/data/redirects.mjs';

const all: Record<string, string> = { ...redirects, ...extraServerRedirects };

test('no redirect chains: no target is itself a redirect source', () => {
  for (const [from, to] of Object.entries(all)) assert.ok(!(to in all), `${from} -> ${to} chains`);
});

test('nothing is redirected to the homepage except /index.html', () => {
  for (const [from, to] of Object.entries(all)) if (to === '/') assert.equal(from, '/index.html');
});

test('targets are site-relative paths with a trailing slash', () => {
  for (const [from, to] of Object.entries(all)) {
    assert.match(to, /^\/([a-z0-9-]+\/)*$/, `${from} -> ${to}`);
    assert.ok(from.startsWith('/'), from);
  }
});

test('the old numbered blog posts keep their redirects', () => {
  for (let i = 1; i <= 10; i++) {
    assert.ok(all[`/blog-post${i}.html`], `/blog-post${i}.html`);
    assert.equal(all[`/blog-post-${i}.html`], all[`/blog-post${i}.html`]);
  }
});
