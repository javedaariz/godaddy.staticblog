// Local development: creates .dev.vars (git-ignored) with a random admin token, once.
import { existsSync, writeFileSync, readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
if (!existsSync('.dev.vars')) writeFileSync('.dev.vars', `ADMIN_TOKEN=${randomBytes(24).toString('base64url')}\n`);
console.log(`Local admin token (${'.dev.vars'}): ${readFileSync('.dev.vars', 'utf8').match(/ADMIN_TOKEN=(.*)/)?.[1]}`);
