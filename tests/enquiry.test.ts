import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateEnquiry, looksLikeSecret, LIMITS, type Enquiry } from '../src/lib/enquiry.ts';

const services = ['technology-consultation', 'architecture-review'];
const good: Enquiry = { name: 'Sam Example', email: 'sam@example.co.uk', company: 'Example Ltd', service: 'architecture-review', budget: '500-2000', description: 'We run an ASP.NET MVC app and want a review before scaling.' };

test('a complete enquiry passes', () => {
  const r = validateEnquiry(good, services);
  assert.equal(r.ok, true);
  assert.equal(r.spam, false);
  assert.deepEqual(r.errors, {});
});

test('missing fields are reported', () => {
  const r = validateEnquiry({ name: '', email: '', service: '', budget: '', description: '' }, services);
  assert.equal(r.ok, false);
  for (const k of ['name', 'email', 'service', 'budget', 'description']) assert.ok(k in r.errors, k);
  assert.ok(!('company' in r.errors), 'company is optional');
});

test('invalid email, unknown service and budget are rejected', () => {
  const r = validateEnquiry({ ...good, email: 'not-an-email', service: 'hacking', budget: 'a-million' }, services);
  assert.ok(r.errors.email && r.errors.service && r.errors.budget);
});

test('length limits: too short, too long, extreme input', () => {
  assert.ok(validateEnquiry({ ...good, description: 'hi' }, services).errors.description);
  assert.ok(validateEnquiry({ ...good, description: 'x'.repeat(LIMITS.descriptionMax + 1) }, services).errors.description);
  assert.ok(validateEnquiry({ ...good, name: 'n'.repeat(1000) }, services).errors.name);
  assert.ok(validateEnquiry({ ...good, email: 'a'.repeat(300) + '@example.com' }, services).errors.email);
});

test('honeypot marks spam and never passes', () => {
  const r = validateEnquiry({ ...good, website: 'http://spam.example' }, services);
  assert.equal(r.spam, true);
  assert.equal(r.ok, false);
});

test('credentials in the description are refused', () => {
  const cases = [
    'Our db password: hunter2 please check',
    'Server=x;Database=y;User Id=z;Password=abc123;',
    'key AKIAABCDEFGHIJKLMNOP for s3',
    '-----BEGIN RSA PRIVATE KEY-----',
    'token ghp_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  ];
  for (const c of cases) {
    assert.equal(looksLikeSecret(c), true, c);
    assert.ok(validateEnquiry({ ...good, description: c.padEnd(40, ' more context') }, services).errors.description, c);
  }
  assert.equal(looksLikeSecret('We need help choosing a password manager for the team.'), false);
});
