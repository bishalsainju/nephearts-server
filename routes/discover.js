import { Router } from 'express'
import { dbAll, dbFirst, parseJsonArray, parseIntent } from '../db/database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const GENDER_MAP = { 'Men': 'Man', 'Women': 'Woman', 'Non-binary': 'Non-binary' }

router.get('/', requireAuth, async (req, res) => {
  try {
    const { verified_only, location_scope = 'everywhere' } = req.query
    const filterCity    = (req.query.filter_city    || '').trim()
    const filterState   = (req.query.filter_state   || '').trim()
    const filterCountry = (req.query.filter_country || '').trim()

    // Fetch logged-in user's profile for preferences
    const me = await dbFirst(
      'SELECT name, city, state, country, show_me, preferred_age_min, preferred_age_max FROM profiles WHERE user_id = ?',
      [req.userId]
    )

    let sql, args

    // TEMP (testing only): Pooja Bhattarai's Discover feed is hard-pinned to
    // only Bishal Test2, bypassing every normal filter, so QA can reliably
    // reach that specific pairing. Remove this branch once testing wraps up.
    if ((me?.name || '').toLowerCase().startsWith('pooja bhattarai')) {
      sql = `
        SELECT p.user_id, p.name, p.age, p.gender, p.intent,
               p.city, p.state, p.country, p.hometown,
               p.bio, p.height, p.occupation, p.education,
               p.drinking, p.smoking, p.diet, p.religion, p.community,
               p.interests, p.languages, p.is_verified, p.avatar_seed, p.photos
        FROM profiles p
        WHERE LOWER(REPLACE(p.name, ' ', '')) LIKE 'bishaltest2%'
        LIMIT 200
      `
      args = []
    } else {
      // Age range: always use the user's saved preference
      const minAge = me?.preferred_age_min || 18
      const maxAge = me?.preferred_age_max || 80

      sql = `
        SELECT p.user_id, p.name, p.age, p.gender, p.intent,
               p.city, p.state, p.country, p.hometown,
               p.bio, p.height, p.occupation, p.education,
               p.drinking, p.smoking, p.diet, p.religion, p.community,
               p.interests, p.languages, p.is_verified, p.avatar_seed, p.photos
        FROM profiles p
        WHERE p.user_id != ?
        AND p.user_id NOT IN (SELECT to_user_id FROM likes WHERE from_user_id = ?)
        AND p.age BETWEEN ? AND ?
      `
      args = [req.userId, req.userId, minAge, maxAge]

      // Explicit location filters override scope selector
      if (filterCity || filterState || filterCountry) {
        if (filterCity)    { sql += ' AND LOWER(p.city)    = LOWER(?)'; args.push(filterCity) }
        if (filterState)   { sql += ' AND LOWER(p.state)   = LOWER(?)'; args.push(filterState) }
        if (filterCountry) { sql += ' AND LOWER(p.country) = LOWER(?)'; args.push(filterCountry) }
      } else if (location_scope === 'city' && me?.city) {
        sql += ' AND p.city = ?'
        args.push(me.city)
        if (me.country) { sql += ' AND p.country = ?'; args.push(me.country) }
      } else if (location_scope === 'state' && me?.state) {
        sql += ' AND p.state = ?'
        args.push(me.state)
        if (me.country) { sql += ' AND p.country = ?'; args.push(me.country) }
      } else if (location_scope === 'country' && me?.country) {
        sql += ' AND p.country = ?'
        args.push(me.country)
      }

      // Gender filter: always respect the user's "Show me" preference from their profile
      const showMe = me?.show_me || 'Everyone'
      if (showMe !== 'Everyone') {
        sql += ' AND p.gender = ?'
        args.push(GENDER_MAP[showMe] || showMe)
      }

      if (verified_only === 'true') sql += ' AND p.is_verified = 1'
      sql += ' ORDER BY p.updated_at DESC LIMIT 200'
    }

    const profiles = await dbAll(sql, args)
    res.json(profiles.map(p => ({
      ...p,
      intent: parseIntent(p.intent),
      interests: parseJsonArray(p.interests),
      languages: parseJsonArray(p.languages),
      photos: parseJsonArray(p.photos),
    })))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load profiles' })
  }
})

export default router
