import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import { dbAll, dbRun } from '../db/database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

function matchKey(a, b) { return [a, b].sort().join(':') }

router.get('/:otherId', requireAuth, async (req, res) => {
  try {
    const key = matchKey(req.userId, req.params.otherId)
    const messages = await dbAll(
      'SELECT id, sender_id, content, created_at FROM messages WHERE match_key = ? ORDER BY created_at ASC LIMIT 200',
      [key]
    )
    res.json(messages)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not fetch messages' })
  }
})

router.post('/:otherId', requireAuth, async (req, res) => {
  try {
    const { content } = req.body
    if (!content?.trim()) return res.status(400).json({ error: 'Empty message' })

    const key        = matchKey(req.userId, req.params.otherId)
    const id         = uuid()
    const created_at = Math.floor(Date.now() / 1000)

    await dbRun(
      'INSERT INTO messages (id, match_key, sender_id, content, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, key, req.userId, content.trim(), created_at]
    )

    res.json({ id, sender_id: req.userId, content: content.trim(), created_at })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Send failed' })
  }
})

export default router
