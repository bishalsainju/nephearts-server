import { Router } from 'express'
import { dbRun } from '../db/database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const ALLOWED = [
  'name', 'age', 'gender', 'intent', 'city', 'country', 'state', 'bio', 'height', 'religion',
  'interests', 'interested_in', 'hometown', 'community', 'occupation', 'education',
  'drinking', 'smoking', 'diet', 'languages', 'show_me', 'preferred_age_min', 'preferred_age_max',
  'photos',
]

const JSON_FIELDS = new Set(['interests', 'languages', 'photos'])
const INT_FIELDS  = new Set(['age', 'preferred_age_min', 'preferred_age_max'])

router.patch('/me', requireAuth, async (req, res) => {
  try {
    const updates = {}
    for (const key of ALLOWED) {
      if (req.body[key] === undefined) continue
      const val = req.body[key]
      if (key === 'intent') {
        updates.intent = Array.isArray(val) ? JSON.stringify(val) : val
      } else if (JSON_FIELDS.has(key)) {
        updates[key] = JSON.stringify(val)
      } else if (INT_FIELDS.has(key)) {
        updates[key] = parseInt(val)
      } else {
        updates[key] = val
      }
    }
    if (Object.keys(updates).length === 0) return res.json({ ok: true })

    const vals = Object.values(updates)
    const sets = Object.keys(updates).map((k, i) => `${k} = $${i + 1}`).join(', ')
    await dbRun(
      `UPDATE profiles SET ${sets}, updated_at = EXTRACT(EPOCH FROM NOW())::BIGINT WHERE user_id = $${vals.length + 1}`,
      [...vals, req.userId]
    )
    res.json({ ok: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Update failed' })
  }
})

export default router
