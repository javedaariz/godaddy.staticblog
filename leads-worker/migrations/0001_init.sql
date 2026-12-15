-- Leads from enquiry forms. Only what the form asks for; no IP address, no user agent.
CREATE TABLE leads (
  id TEXT PRIMARY KEY,               -- random UUID
  created TEXT NOT NULL,             -- UTC ISO time
  site TEXT NOT NULL,                -- origin host the form was sent from
  page TEXT,                         -- page path only
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  service TEXT NOT NULL,
  budget TEXT NOT NULL,
  timeline TEXT,
  contact_method TEXT,
  description TEXT NOT NULL,
  marketing_consent INTEGER NOT NULL DEFAULT 0,  -- 1 only if the separate newsletter box was ticked
  status TEXT NOT NULL DEFAULT 'new', -- new | qualified | contacted | consultation-scheduled | proposal-sent | won | lost
  updated TEXT NOT NULL,
  last_contact TEXT                  -- retention runs from here when set
);
CREATE INDEX leads_created ON leads (created);
CREATE INDEX leads_status ON leads (status, created);

-- Status changes and admin reads, for accountability.
CREATE TABLE audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  action TEXT NOT NULL,              -- list | status | export | delete
  lead_id TEXT,
  detail TEXT
);

-- Rate limiting: submissions per visitor key per hour. Keys are salted hashes, rotated daily.
CREATE TABLE rate (
  hour TEXT NOT NULL,                -- YYYY-MM-DDTHH
  key TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (hour, key)
);
CREATE TABLE salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL);
