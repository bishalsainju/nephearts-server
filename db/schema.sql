CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,
  email       TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at  INTEGER DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  age         INTEGER NOT NULL,
  gender      TEXT,
  intent      TEXT,
  city        TEXT,
  bio         TEXT,
  height      TEXT,
  religion    TEXT,
  interests   TEXT DEFAULT '[]',
  is_verified INTEGER DEFAULT 0,
  avatar_seed TEXT DEFAULT '30',
  updated_at  INTEGER DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS likes (
  from_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   INTEGER DEFAULT (unixepoch()),
  PRIMARY KEY (from_user_id, to_user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id         TEXT PRIMARY KEY,
  match_key  TEXT NOT NULL,
  sender_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at INTEGER DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_messages_match ON messages(match_key, created_at);
CREATE INDEX IF NOT EXISTS idx_likes_from     ON likes(from_user_id);
CREATE INDEX IF NOT EXISTS idx_likes_to       ON likes(to_user_id);
