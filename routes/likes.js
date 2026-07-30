import { Router } from 'express'
import { dbFirst, dbRun } from '../db/database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.post('/', requireAuth, async (req, res) => {
  try {
    const { to_user_id, action } = req.body
    if (!to_user_id || !['like', 'pass'].includes(action))
      return res.status(400).json({ error: 'to_user_id and action (like|pass) required' })

    await dbRun(
      'INSERT INTO likes (from_user_id, to_user_id, action) VALUES (?, ?, ?) ON CONFLICT DO NOTHING',
      [req.userId, to_user_id, action]
    )

    let matched = false
    if (action === 'like') {
      matched = !!(await dbFirst(
        "SELECT 1 FROM likes WHERE from_user_id = ? AND to_user_id = ? AND action = 'like'",
        [to_user_id, req.userId]
      ))
    }

    res.json({ matched })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Swipe failed' })
  }
})

export default router
