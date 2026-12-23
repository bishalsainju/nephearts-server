import pg from 'pg'
const { Pool } = pg

let pool

function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 10,
    })
  }
  return pool
}

// Auto-convert SQLite ? placeholders to PostgreSQL $1, $2, $3...
function toPg(sql) {
  let i = 0
  return sql.replace(/\?/g, () => `$${++i}`)
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id          TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  age              INTEGER NOT NULL,
  gender           TEXT,
  intent           TEXT,
  city             TEXT,
  state            TEXT,
  country          TEXT,
  hometown         TEXT,
  bio              TEXT,
  height           TEXT,
  religion         TEXT,
  community        TEXT,
  occupation       TEXT,
  education        TEXT,
  drinking         TEXT,
  smoking          TEXT,
  diet             TEXT,
  interests        TEXT DEFAULT '[]',
  languages        TEXT DEFAULT '[]',
  is_verified      INTEGER DEFAULT 0,
  avatar_seed      TEXT DEFAULT '30',
  interested_in    TEXT DEFAULT 'Everyone',
  show_me          TEXT DEFAULT 'Everyone',
  preferred_age_min INTEGER DEFAULT 18,
  preferred_age_max INTEGER DEFAULT 80,
  photos           TEXT DEFAULT '[]',
  last_active_at   BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT,
  updated_at       BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT
);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS photos TEXT DEFAULT '[]';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_active_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT;

CREATE TABLE IF NOT EXISTS likes (
  from_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action       TEXT DEFAULT 'like',
  created_at   BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT,
  PRIMARY KEY (from_user_id, to_user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id         TEXT PRIMARY KEY,
  match_key  TEXT NOT NULL,
  sender_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT
);

CREATE INDEX IF NOT EXISTS idx_messages_match ON messages(match_key, created_at);
CREATE INDEX IF NOT EXISTS idx_likes_from     ON likes(from_user_id);
CREATE INDEX IF NOT EXISTS idx_likes_to       ON likes(to_user_id);
`

export async function initDb() {
  const p = getPool()
  await p.query(SCHEMA)
  return p
}

export function getDb() {
  return getPool()
}

export async function dbFirst(sql, args = []) {
  const res = await getPool().query(toPg(sql), args)
  return res.rows[0] ?? null
}

export async function dbAll(sql, args = []) {
  const res = await getPool().query(toPg(sql), args)
  return res.rows
}

export async function dbRun(sql, args = []) {
  return getPool().query(toPg(sql), args)
}

// Parses a TEXT column that's supposed to hold a JSON array (photos,
// interests, languages). Falls back to [] on malformed/legacy data instead
// of throwing — one bad row must never 500 an entire list endpoint.
export function parseJsonArray(value) {
  if (Array.isArray(value)) return value
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// `intent` has a legacy shape some rows still carry: either a JSON-encoded
// array string (`'["dating"]'`, written by profiles.js's PATCH handler) or a
// bare legacy string (`'dating'`, written directly by old seed data). Unlike
// parseJsonArray, a bare non-JSON string here is a valid legacy value, not
// malformed data — it becomes a single-element array instead of [].
export function parseIntent(value) {
  if (Array.isArray(value)) return value
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : [parsed].filter(Boolean)
  } catch {
    return [value]
  }
}
