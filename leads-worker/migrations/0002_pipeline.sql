-- Sales pipeline upgrade (December 2026): communication history, follow-ups and duplicate flags.
-- The Worker also creates these tables if missing (src/index.ts), so both paths are idempotent.
CREATE TABLE IF NOT EXISTS lead_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id TEXT NOT NULL,
  ts TEXT NOT NULL,
  kind TEXT NOT NULL,                -- note | email | call | meeting
  text TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS lead_notes_lead ON lead_notes (lead_id, ts);

CREATE TABLE IF NOT EXISTS lead_followup (
  lead_id TEXT PRIMARY KEY,
  owner TEXT,
  next_action TEXT,
  next_action_due TEXT,              -- YYYY-MM-DD
  duplicate_of TEXT                  -- earlier lead with the same email within 30 days
);
CREATE INDEX IF NOT EXISTS leads_email ON leads (email, created);

-- Old status name -> new pipeline name.
UPDATE leads SET status = 'discovery-scheduled' WHERE status = 'consultation-scheduled';
