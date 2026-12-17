// Cloudflare Worker entry: binds the D1 database to the Store interface used by app.ts.
import { handle, purge, type Config, type Deps, type LeadRow, type Store } from './app.ts';
import type { FollowUp, Lead, Note, Status } from './lib.ts';
import panelHtml from './panel/index.html';
import panelJs from './panel/app.js.txt';
import panelCss from './panel/app.css.txt';

export interface Env extends Config {
  DB: D1Database;
  /** Optional send_email binding (wrangler.toml). Unused until NOTIFY_EMAIL_TO and _FROM are set. */
  EMAIL?: { send(message: unknown): Promise<unknown> };
}

// Tables added after the first release. Created here as well as in migrations/0002, so the
// Worker works even if a deploy skipped `wrangler d1 migrations apply`. Both are idempotent.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS lead_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id TEXT NOT NULL, ts TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS lead_notes_lead ON lead_notes (lead_id, ts)`,
  `CREATE TABLE IF NOT EXISTS lead_followup (lead_id TEXT PRIMARY KEY, owner TEXT, next_action TEXT, next_action_due TEXT, duplicate_of TEXT)`,
  `CREATE INDEX IF NOT EXISTS leads_email ON leads (email, created)`,
];
let schemaReady: Promise<unknown> | null = null;
const ensureSchema = (db: D1Database) => (schemaReady ??= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => { schemaReady = null; throw e; }));
const SELECT_ROW = 'SELECT leads.*, f.owner, f.next_action, f.next_action_due, f.duplicate_of FROM leads LEFT JOIN lead_followup f ON f.lead_id = leads.id';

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
      // Rows saved before the pipeline change may still say 'consultation-scheduled'.
      const st = status === 'discovery-scheduled' ? ['discovery-scheduled', 'consultation-scheduled'] : status ? [status] : null;
      const q = st ? db.prepare(`${SELECT_ROW} WHERE leads.status IN (${st.map(() => '?').join(',')}) ORDER BY created DESC LIMIT ?`).bind(...st, limit) : db.prepare(`${SELECT_ROW} ORDER BY created DESC LIMIT ?`).bind(limit);
      return (await q.all<LeadRow>()).results;
    },
    async get(id) {
      return db.prepare(`${SELECT_ROW} WHERE leads.id = ?`).bind(id).first<LeadRow>();
    },
    async findRecent(email, since, excludeId) {
      return db.prepare('SELECT id, created FROM leads WHERE email = ? AND created >= ? AND id != ? ORDER BY created DESC LIMIT 1').bind(email, since, excludeId).first<{ id: string; created: string }>();
    },
    async notes(id) {
      return (await db.prepare('SELECT id, lead_id, ts, kind, text FROM lead_notes WHERE lead_id = ? ORDER BY ts DESC, id DESC').bind(id).all<Note>()).results;
    },
    async addNote(id, kind, text, now) {
      const r = await db.prepare('INSERT INTO lead_notes (lead_id, ts, kind, text) SELECT id, ?, ?, ? FROM leads WHERE id = ?').bind(now, kind, text, id).run();
      if ((r.meta.changes ?? 0) === 0) return false;
      // Logging an email, call or meeting counts as contact for retention purposes.
      if (kind !== 'note') await db.prepare('UPDATE leads SET last_contact = ?, updated = ? WHERE id = ?').bind(now, now, id).run();
      return true;
    },
    async setFollowUp(f: FollowUp) {
      const r = await db
        .prepare('INSERT INTO lead_followup (lead_id, owner, next_action, next_action_due, duplicate_of) VALUES (?, ?, ?, ?, ?) ON CONFLICT(lead_id) DO UPDATE SET owner = excluded.owner, next_action = excluded.next_action, next_action_due = excluded.next_action_due, duplicate_of = excluded.duplicate_of')
        .bind(f.lead_id, f.owner, f.next_action, f.next_action_due, f.duplicate_of)
        .run();
      return (r.meta.changes ?? 0) > 0;
    },
    async setStatus(id, status, now) {
      const contacted = status === 'new' || status === 'qualified' ? null : now;
      const r = await db.prepare('UPDATE leads SET status = ?, updated = ?, last_contact = COALESCE(?, last_contact) WHERE id = ?').bind(status, now, contacted, id).run();
      return (r.meta.changes ?? 0) > 0;
    },
    async remove(id) {
      const [r] = await db.batch([
        db.prepare('DELETE FROM leads WHERE id = ?').bind(id),
        db.prepare('DELETE FROM lead_notes WHERE lead_id = ?').bind(id),
        db.prepare('DELETE FROM lead_followup WHERE lead_id = ? OR duplicate_of = ?').bind(id, id),
      ]);
      return (r.meta.changes ?? 0) > 0;
    },
    async audit(action, leadId, detail, now) {
      await db.prepare('INSERT INTO audit (ts, action, lead_id, detail) VALUES (?, ?, ?, ?)').bind(now, action, leadId, detail).run();
    },
    async problems(sinceIso) {
      const r = await db.prepare("SELECT ts, action, detail FROM audit WHERE ts >= ? AND (action = 'turnstile_failed' OR (action = 'notify_email' AND (detail LIKE 'failed%' OR detail = 'skipped daily cap'))) ORDER BY ts DESC LIMIT 20").bind(sinceIso).all<{ ts: string; action: string; detail: string | null }>();
      return r.results;
    },
    async purge(cutoff, hourCutoff, today) {
      await db.batch([
        db.prepare('DELETE FROM lead_notes WHERE lead_id IN (SELECT id FROM leads WHERE COALESCE(last_contact, created) < ?)').bind(cutoff),
        db.prepare('DELETE FROM lead_followup WHERE lead_id IN (SELECT id FROM leads WHERE COALESCE(last_contact, created) < ?)').bind(cutoff),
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
      await ensureSchema(env.DB);
      return await handle(req, env, { store: d1Store(env.DB), defer: (p) => ctx.waitUntil(p), email: env.EMAIL as Deps['email'], panel: { html: panelHtml, js: panelJs, css: panelCss } });
    } catch (err) {
      console.error(err);
      return new Response(JSON.stringify({ error: 'Server error' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
  },
  async scheduled(_c: ScheduledController, env: Env): Promise<void> {
    await ensureSchema(env.DB);
    await purge(env, d1Store(env.DB));
  },
};
