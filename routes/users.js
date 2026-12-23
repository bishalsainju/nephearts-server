import { Router } from 'express'
import { dbFirst, parseJsonArray } from '../db/database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const profile = await dbFirst(
      `SELECT p.user_id, p.name, p.age, p.gender, p.intent, p.city, p.state, p.country,
              p.bio, p.height, p.hometown, p.religion, p.community, p.occupation,
              p.education, p.drinking, p.smoking, p.diet, p.languages, p.interests,
              p.is_verified, p.avatar_seed, p.updated_at, p.photos
       FROM profiles p WHERE p.user_id = ?`,
      [req.params.id]
    )
    if (!profile) return res.status(404).json({ error: 'Profile not found' })
    profile.interests = parseJsonArray(profile.interests)
    profile.languages = parseJsonArray(profile.languages)
    profile.photos    = parseJsonArray(profile.photos)
    try {
      const parsed = JSON.parse(profile.intent || '[]')
      profile.intent = Array.isArray(parsed) ? parsed : [parsed].filter(Boolean)
    } catch {
      profile.intent = profile.intent ? [profile.intent] : []
    }
    res.json(profile)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load profile' })
  }
})

export default router
