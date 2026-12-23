import { Router } from 'express'
import { dbFirst, dbAll, dbRun, parseJsonArray } from '../db/database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const POSITIVE_ACTIONS = ['like', 'super_like']

router.post('/', requireAuth, async (req, res) => {
  try {
    const { to_user_id, action } = req.body
    if (!to_user_id || !['like', 'pass', 'super_like'].includes(action))
      return res.status(400).json({ error: 'to_user_id and action (like|pass|super_like) required' })

    await dbRun(
      'INSERT INTO likes (from_user_id, to_user_id, action) VALUES (?, ?, ?) ON CONFLICT DO NOTHING',
      [req.userId, to_user_id, action]
    )

    let matched = false
    if (POSITIVE_ACTIONS.includes(action)) {
      matched = !!(await dbFirst(
        "SELECT 1 FROM likes WHERE from_user_id = ? AND to_user_id = ? AND action IN ('like', 'super_like')",
        [to_user_id, req.userId]
      ))
    }

    res.json({ matched })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Swipe failed' })
  }
})

// People who liked/super-liked me that I haven't acted on yet (any action from me dismisses them here).
router.get('/liked-me', requireAuth, async (req, res) => {
  try {
    const rows = await dbAll(
      `SELECT p.user_id, p.name, p.age, p.gender, p.city, p.state, p.country,
              p.bio, p.avatar_seed, p.is_verified, p.interests, p.photos,
              l.action AS their_action
       FROM likes l
       JOIN profiles p ON p.user_id = l.from_user_id
       WHERE l.to_user_id = ? AND l.action IN ('like', 'super_like')
       AND l.from_user_id NOT IN (SELECT to_user_id FROM likes WHERE from_user_id = ?)
       ORDER BY l.created_at DESC`,
      [req.userId, req.userId]
    )
    res.json(rows.map(p => ({ ...p, interests: parseJsonArray(p.interests), photos: parseJsonArray(p.photos) })))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load likes' })
  }
})

// People I liked/super-liked, with whether it became a match.
router.get('/i-liked', requireAuth, async (req, res) => {
  try {
    const rows = await dbAll(
      `SELECT p.user_id, p.name, p.age, p.gender, p.city, p.state, p.country,
              p.bio, p.avatar_seed, p.is_verified, p.interests, p.photos,
              l.action AS my_action,
              EXISTS(
                SELECT 1 FROM likes r
                WHERE r.from_user_id = l.to_user_id AND r.to_user_id = l.from_user_id
                AND r.action IN ('like', 'super_like')
              ) AS matched
       FROM likes l
       JOIN profiles p ON p.user_id = l.to_user_id
       WHERE l.from_user_id = ? AND l.action IN ('like', 'super_like')
       ORDER BY l.created_at DESC`,
      [req.userId]
    )
    res.json(rows.map(p => ({ ...p, interests: parseJsonArray(p.interests), photos: parseJsonArray(p.photos), matched: !!p.matched })))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load sent likes' })
  }
})

export default router
