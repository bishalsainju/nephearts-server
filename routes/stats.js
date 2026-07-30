import { Router } from 'express'
import { dbFirst } from '../db/database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, async (req, res) => {
  try {
    const uid = req.userId

    const [matches, likedYou, passed, liked] = await Promise.all([
      // Mutual likes
      dbFirst(`SELECT COUNT(*) AS n FROM likes a
               JOIN likes b ON b.from_user_id = a.to_user_id AND b.to_user_id = a.from_user_id
               WHERE a.from_user_id = ? AND a.action = 'like' AND b.action = 'like'`, [uid]),
      // People who liked you but you haven't liked back
      dbFirst(`SELECT COUNT(*) AS n FROM likes
               WHERE to_user_id = ? AND action = 'like'
               AND from_user_id NOT IN (
                 SELECT to_user_id FROM likes WHERE from_user_id = ? AND action = 'like'
               )`, [uid, uid]),
      // People you passed on
      dbFirst(`SELECT COUNT(*) AS n FROM likes WHERE from_user_id = ? AND action = 'pass'`, [uid]),
      // People you liked (including matches)
      dbFirst(`SELECT COUNT(*) AS n FROM likes WHERE from_user_id = ? AND action = 'like'`, [uid]),
    ])

    res.json({
      matches:   matches?.n   || 0,
      liked_you: likedYou?.n  || 0,
      passed:    passed?.n    || 0,
      liked:     liked?.n     || 0,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load stats' })
  }
})

export default router
