// Cloudflare Worker entry: binds the D1 database to the Store interface used by app.ts.
import { handle, purge, type Config, type Store } from './app.ts';
import type { Lead, Status } from './lib.ts';

export interface Env extends Config {
  DB: D1Database;
}

function d1Store(db: D1Database): Store {
  return {
    async salt(day) {
      const row = await db.prepare('SELECT salt FROM salts WHERE day = ?').bind(day).first<{ salt: string }>();
      if (row) return row.salt;
      const salt = crypto.randomUUID() + crypto.randomUUID();
      await db.prepare('INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)').bind(day, salt).run();
      return (await db.prepare('SELECT salt FROM salts WHERE day = ?').bind(day).first<{ salt: string }>())!.salt;
    },
    async hit(hour, key) {
      const row = await db.prepare('INSERT INTO rate (hour, key, n) VALUES (?, ?, 1) ON CONFLICT(hour, key) DO UPDATE SET n = n + 1 RETURNING n').bind(hour, key).first<{ n: number }>();
      return row?.n ?? 1;
    },
    async insert(l: Lead) {
      await db
        .prepare('INSERT INTO leads (id, created, site, page, name, email, company, service, budget, timeline, contact_method, description, marketing_consent, status, updated, last_contact) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(l.id, l.created, l.site, l.page, l.name, l.email, l.company, l.service, l.budget, l.timeline, l.contact_method, l.description, l.marketing_consent, l.status, l.updated, l.last_contact)
        .run();
    },
    async list(status: Status | null, limit: number) {
      const q = status ? db.prepare('SELECT * FROM leads WHERE status = ? ORDER BY created DESC LIMIT ?').bind(status, limit) : db.prepare('SELECT * FROM leads ORDER BY created DESC LIMIT ?').bind(limit);
      return (await q.all<Lead>()).results;
    },
    async setStatus(id, status, now) {
      const contacted = status === 'new' || status === 'qualified' ? null : now;
      const r = await db.prepare('UPDATE leads SET status = ?, updated = ?, last_contact = COALESCE(?, last_contact) WHERE id = ?').bind(status, now, contacted, id).run();
      return (r.meta.changes ?? 0) > 0;
    },
    async remove(id) {
      const r = await db.prepare('DELETE FROM leads WHERE id = ?').bind(id).run();
      return (r.meta.changes ?? 0) > 0;
    },
    async audit(action, leadId, detail, now) {
      await db.prepare('INSERT INTO audit (ts, action, lead_id, detail) VALUES (?, ?, ?, ?)').bind(now, action, leadId, detail).run();
    },
    async purge(cutoff, hourCutoff, today) {
      await db.batch([
        db.prepare('DELETE FROM leads WHERE COALESCE(last_contact, created) < ?').bind(cutoff),
        db.prepare('DELETE FROM rate WHERE hour < ?').bind(hourCutoff),
        db.prepare('DELETE FROM salts WHERE day < ?').bind(today),
        db.prepare('DELETE FROM audit WHERE ts < ?').bind(cutoff),
      ]);
    },
  };
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      return await handle(req, env, { store: d1Store(env.DB), defer: (p) => ctx.waitUntil(p) });
    } catch (err) {
      console.error(err);
      return new Response(JSON.stringify({ error: 'Server error' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
  },
  async scheduled(_c: ScheduledController, env: Env): Promise<void> {
    await purge(env, d1Store(env.DB));
  },
};
