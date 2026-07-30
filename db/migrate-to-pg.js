import 'dotenv/config'
import { createClient } from '@libsql/client'
import pg from 'pg'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const sqlite = createClient({ url: `file:${join(__dirname, '../../nephearts.db')}` })
const pool   = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })

async function migrate() {
  console.log('Creating schema...')
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
      created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT
    );
    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL, age INTEGER NOT NULL, gender TEXT, intent TEXT,
      city TEXT, state TEXT, country TEXT, hometown TEXT, bio TEXT, height TEXT,
      religion TEXT, community TEXT, occupation TEXT, education TEXT,
      drinking TEXT, smoking TEXT, diet TEXT,
      interests TEXT DEFAULT '[]', languages TEXT DEFAULT '[]',
      is_verified INTEGER DEFAULT 0, avatar_seed TEXT DEFAULT '30',
      interested_in TEXT DEFAULT 'Everyone', show_me TEXT DEFAULT 'Everyone',
      preferred_age_min INTEGER DEFAULT 18, preferred_age_max INTEGER DEFAULT 80,
      updated_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT
    );
    CREATE TABLE IF NOT EXISTS likes (
      from_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      to_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action TEXT DEFAULT 'like',
      created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT,
      PRIMARY KEY (from_user_id, to_user_id)
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY, match_key TEXT NOT NULL,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL, created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT
    );
    CREATE INDEX IF NOT EXISTS idx_messages_match ON messages(match_key, created_at);
    CREATE INDEX IF NOT EXISTS idx_likes_from ON likes(from_user_id);
    CREATE INDEX IF NOT EXISTS idx_likes_to ON likes(to_user_id);
  `)

  console.log('Migrating users...')
  const users = (await sqlite.execute('SELECT * FROM users')).rows
  for (const u of users) {
    await pool.query(
      'INSERT INTO users (id, email, password_hash, created_at) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      [u.id, u.email, u.password_hash, u.created_at]
    )
  }
  console.log(`  ${users.length} users`)

  console.log('Migrating profiles...')
  const profiles = (await sqlite.execute('SELECT * FROM profiles')).rows
  for (const p of profiles) {
    await pool.query(
      `INSERT INTO profiles (user_id,name,age,gender,intent,city,state,country,hometown,bio,height,
        religion,community,occupation,education,drinking,smoking,diet,interests,languages,
        is_verified,avatar_seed,interested_in,show_me,preferred_age_min,preferred_age_max,updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27)
       ON CONFLICT DO NOTHING`,
      [p.user_id,p.name,p.age,p.gender,p.intent,p.city,p.state,p.country,p.hometown,p.bio,p.height,
       p.religion,p.community,p.occupation,p.education,p.drinking,p.smoking,p.diet,
       p.interests||'[]',p.languages||'[]',p.is_verified||0,p.avatar_seed||'30',
       p.interested_in||'Everyone',p.show_me||'Everyone',
       p.preferred_age_min||18,p.preferred_age_max||80,p.updated_at]
    )
  }
  console.log(`  ${profiles.length} profiles`)

  console.log('Migrating likes...')
  const likes = (await sqlite.execute('SELECT * FROM likes')).rows
  for (const l of likes) {
    await pool.query(
      'INSERT INTO likes (from_user_id,to_user_id,action,created_at) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      [l.from_user_id, l.to_user_id, l.action||'like', l.created_at]
    )
  }
  console.log(`  ${likes.length} likes`)

  console.log('Migrating messages...')
  const messages = (await sqlite.execute('SELECT * FROM messages')).rows
  for (const m of messages) {
    await pool.query(
      'INSERT INTO messages (id,match_key,sender_id,content,created_at) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
      [m.id, m.match_key, m.sender_id, m.content, m.created_at]
    )
  }
  console.log(`  ${messages.length} messages`)

  console.log('\n✅ Migration complete!')
  await pool.end()
}

migrate().catch(err => { console.error(err); process.exit(1) })
