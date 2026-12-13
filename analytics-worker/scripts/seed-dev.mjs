// LOCAL DEVELOPMENT ONLY: fills the local D1 database with made-up sample visits so the panel
// can be tried before the site sends real data. It refuses to touch the remote database.
//   npm run seed:dev   (after `npm run dev` has created the local database)
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const pick = (list) => { let r = Math.random() * list.reduce((s, x) => s + x[1], 0); for (const [v, w] of list) { if ((r -= w) <= 0) return v; } return list[0][0]; };
const pages = [['/', 30], ['/mobiles/best-phones-under-500-uk/', 18], ['/cars/best-small-electric-cars-uk/', 14], ['/find/', 12], ['/software/best-accounting-software-uk/', 10], ['/tools/software-cost-calculator/', 6], ['/discover/', 5], ['/about/', 2], ['/privacy/', 1]];
const refs = [[null, 40], ['google.co.uk', 30], ['google.com', 8], ['bing.com', 6], ['reddit.com', 5], ['duckduckgo.com', 4], ['linkedin.com', 3], ['pinterest.co.uk', 2]];
const places = [[['GB', 'England', 'London'], 22], [['GB', 'England', 'Manchester'], 8], [['GB', 'England', 'Birmingham'], 7], [['GB', 'Scotland', 'Glasgow'], 4], [['GB', 'Scotland', 'Edinburgh'], 4], [['GB', 'England', 'Leeds'], 4], [['GB', 'Wales', 'Cardiff'], 3], [['GB', 'Northern Ireland', 'Belfast'], 2], [['IE', 'Leinster', 'Dublin'], 4], [['US', 'California', 'San Francisco'], 3], [['IN', 'Maharashtra', 'Mumbai'], 3], [['DE', 'Berlin', 'Berlin'], 2], [['AE', 'Dubai', 'Dubai'], 2], [['GB', null, null], 2]];
const devs = [[['Mobile', 'Safari', 'iOS'], 30], [['Mobile', 'Chrome', 'Android'], 24], [['Desktop', 'Chrome', 'Windows'], 22], [['Desktop', 'Safari', 'macOS'], 10], [['Desktop', 'Edge', 'Windows'], 6], [['Tablet', 'Safari', 'iOS'], 5], [['Desktop', 'Firefox', 'Linux'], 3]];
const q = (v) => (v === null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);

const rows = [];
const ingest = [];
const today = new Date();
for (let d = 29; d >= 0; d--) {
  const date = new Date(today.getTime() - d * 86400000);
  const day = date.toISOString().slice(0, 10);
  const weekend = [0, 6].includes(date.getUTCDay());
  const visitors = Math.round((40 + (29 - d) * 2.2) * (weekend ? 0.75 : 1) * (0.85 + Math.random() * 0.3));
  let n = 0;
  for (let v = 0; v < visitors; v++) {
    const id = randomBytes(16).toString('hex');
    const [country, region, city] = pick(places);
    const [device, browser, os] = pick(devs);
    const ref = pick(refs);
    const views = Math.random() < 0.45 ? 1 : 1 + Math.ceil(Math.random() * 4);
    let t = Date.parse(day) + Math.floor((d === 0 ? Math.min(1, (today - Date.parse(day)) / 86400000) : 1) * Math.random() * 86000000);
    const utm = Math.random() < 0.06 ? ['newsletter', 'email', 'december-picks'] : [null, null, null];
    for (let i = 0; i < views; i++) {
      const ts = new Date(Math.min(t, today.getTime())).toISOString().slice(0, 19) + 'Z';
      rows.push(`(${q(ts)},${q(day)},'pageview',${q(pick(pages))},NULL,${q(id)},${q(i === 0 ? ref : null)},${q(utm[0])},${q(utm[1])},${q(utm[2])},${q(country)},${q(region)},${q(city)},${q(device)},${q(browser)},${q(os)})`);
      n++;
      if (Math.random() < 0.05) { rows.push(`(${q(ts)},${q(day)},'finder_completed','/find/','{"niche":"mobiles"}',${q(id)},NULL,NULL,NULL,NULL,${q(country)},${q(region)},${q(city)},${q(device)},${q(browser)},${q(os)})`); n++; }
      if (Math.random() < 0.04) { rows.push(`(${q(ts)},${q(day)},'outbound_click','/mobiles/best-phones-under-500-uk/','{"product":"pixel-10a"}',${q(id)},NULL,NULL,NULL,NULL,${q(country)},${q(region)},${q(city)},${q(device)},${q(browser)},${q(os)})`); n++; }
      t += 20000 + Math.random() * 200000;
    }
  }
  ingest.push(`(${q(day)},'accepted',${n})`, `(${q(day)},'bot',${Math.round(n * 0.12)})`, `(${q(day)},'opted_out',${Math.round(n * 0.01)})`, `(${q(day)},'invalid',${Math.round(Math.random() * 2)})`);
}
const sql = ['DELETE FROM events;', 'DELETE FROM ingest_log;'];
for (let i = 0; i < rows.length; i += 200) sql.push(`INSERT INTO events (ts,day,name,path,props,visitor,referrer,utm_source,utm_medium,utm_campaign,country,region,city,device,browser,os) VALUES ${rows.slice(i, i + 200).join(',')};`);
sql.push(`INSERT INTO ingest_log (day,outcome,n) VALUES ${ingest.join(',')};`);
writeFileSync('.wrangler/seed.sql', sql.join('\n'));
execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--env', 'dev', '--file', '.wrangler/seed.sql', '--yes'], { stdio: 'inherit' });
console.log(`Seeded ${rows.length} sample events (local only).`);
