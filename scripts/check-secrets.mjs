// Fails if any tracked file looks like it contains a credential. Runs in CI.
// This repository is public: keys, tokens, passwords and commission data must never be committed.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const patterns = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['GitHub fine-grained token', /\bgithub_pat_[A-Za-z0-9_]{40,}\b/],
  ['Stripe secret key', /\b(sk|rk)_live_[A-Za-z0-9]{16,}\b/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Anthropic/OpenAI style key', /\bsk-(ant-)?[A-Za-z0-9_-]{32,}\b/],
  ['connection string password', /\b(AccountKey|SharedAccessKey|Password)=[^;\s"']{6,}/i],
  ['.env file committed', null],
];
const skip = /(^|\/)(package-lock\.json|node_modules\/|dist\/)|\.(png|jpe?g|webp|avif|svg|woff2?|xlsx|pdf|ico)$/;
const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const problems = [];
for (const f of files) {
  if (/(^|\/)\.env(\..+)?$/.test(f) && !f.endsWith('.env.example')) problems.push(`${f}: .env file committed`);
  if (skip.test(f) || f === 'scripts/check-secrets.mjs' || f.startsWith('tests/')) continue;
  const text = readFileSync(f, 'utf8');
  for (const [name, re] of patterns) if (re && re.test(text)) problems.push(`${f}: looks like a ${name}`);
}
if (problems.length) {
  console.error('Possible secrets found:\n' + problems.map((p) => '  ' + p).join('\n'));
  process.exit(1);
}
console.log(`Secret scan: ${files.length} tracked files, nothing found.`);
