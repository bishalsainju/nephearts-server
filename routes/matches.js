import { Router } from 'express'
import { dbAll, parseJsonArray, parseIntent } from '../db/database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

function matchKey(a, b) { return [a, b].sort().join(':') }

router.get('/', requireAuth, async (req, res) => {
  try {
    const me = req.userId

    const matches = await dbAll(`
      SELECT
        p.user_id, p.name, p.age, p.city, p.avatar_seed, p.is_verified, p.intent, p.photos,
        m.content    AS last_message,
        m.created_at AS last_message_at,
        m.sender_id  AS last_sender_id
      FROM likes l1
      JOIN likes l2
        ON l2.from_user_id = l1.to_user_id
       AND l2.to_user_id   = l1.from_user_id
      JOIN profiles p ON p.user_id = l1.to_user_id
      LEFT JOIN messages m ON m.id = (
        SELECT id FROM messages
        WHERE match_key = CASE
          WHEN l1.from_user_id < l1.to_user_id
            THEN l1.from_user_id || ':' || l1.to_user_id
            ELSE l1.to_user_id   || ':' || l1.from_user_id
          END
        ORDER BY created_at DESC LIMIT 1
      )
      WHERE l1.from_user_id = ? AND l1.action IN ('like', 'super_like') AND l2.action IN ('like', 'super_like')
      ORDER BY COALESCE(m.created_at, l1.created_at) DESC
    `, [me])

    res.json(matches.map(m => ({ ...m, intent: parseIntent(m.intent), photos: parseJsonArray(m.photos), match_key: matchKey(me, m.user_id) })))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load matches' })
  }
})

export default router
