-- Visitor analytics. No IP addresses, no full user agents, no cookies or device identifiers.
-- See docs/visitor-analytics.md for what each column holds and why.

-- One row per page view or allow-listed event.
CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,            -- UTC time, to the second (ISO 8601)
  day TEXT NOT NULL,           -- UTC day, YYYY-MM-DD
  name TEXT NOT NULL,          -- 'pageview' or an event from src/lib/analytics.ts
  path TEXT NOT NULL,          -- page path only, no query string
  props TEXT,                  -- event properties (JSON), allow-listed
  visitor TEXT,                -- daily one-way hash; can't be linked across days once the salt is deleted
  referrer TEXT,               -- referring host only
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  country TEXT,                -- ISO 3166-1 alpha-2, from Cloudflare's network
  region TEXT,
  city TEXT,
  device TEXT,                 -- Desktop | Mobile | Tablet
  browser TEXT,                -- family only, no version
  os TEXT                      -- family only, no version
);
CREATE INDEX events_day ON events (day, name);
CREATE INDEX events_ts ON events (ts);
CREATE INDEX events_visitor ON events (day, visitor);

-- Today's salt for the visitor hash. Older salts are deleted every day.
CREATE TABLE salts (
  day TEXT PRIMARY KEY,
  salt TEXT NOT NULL
);

-- Validation: how many beacons were accepted or rejected, and why, per day.
CREATE TABLE ingest_log (
  day TEXT NOT NULL,
  outcome TEXT NOT NULL,       -- accepted | bot | invalid | origin | opted_out | too_large
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, outcome)
);

-- Audit trail of who used the admin panel and what they did. No IP addresses.
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  action TEXT NOT NULL,        -- login | login_failed | view_dashboard | view_events | export_csv | retention_purge
  detail TEXT,
  country TEXT,
  browser TEXT
);
CREATE INDEX audit_ts ON audit_log (ts);
