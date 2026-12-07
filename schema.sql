-- D1 schema for the dentalmarketing-studio database (structure only, no data).
-- Apply with: npx wrangler d1 execute dentalmarketing-studio --remote --file=schema.sql

CREATE TABLE IF NOT EXISTS leads (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  ref          TEXT NOT NULL UNIQUE,
  type         TEXT NOT NULL,              -- 'growth-plan' | 'contact'
  name         TEXT NOT NULL,
  email        TEXT NOT NULL,
  phone        TEXT,
  clinic       TEXT,
  website      TEXT,
  location     TEXT,
  services     TEXT,                       -- JSON array
  goal         TEXT,
  plan         TEXT,
  contact_pref TEXT,
  message      TEXT,
  page         TEXT,
  referrer     TEXT,
  utm          TEXT,                       -- JSON object
  country      TEXT,                       -- two-letter code from the connection, nothing finer
  ip_hash      TEXT,                       -- salted hash, used only to stop floods; the address itself is never stored
  status       TEXT NOT NULL DEFAULT 'new', -- new | contacted | won | lost | spam
  note         TEXT,
  created_at   TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS leads_created ON leads (created_at DESC);

CREATE INDEX IF NOT EXISTS leads_status ON leads (status);

CREATE TABLE IF NOT EXISTS rate (
  k        TEXT PRIMARY KEY,
  n        INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS push_subs (
  endpoint   TEXT PRIMARY KEY,
  label      TEXT,
  created_at TEXT NOT NULL
);
