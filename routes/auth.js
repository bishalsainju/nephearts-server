import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { v4 as uuid } from 'uuid'
import rateLimit from 'express-rate-limit'
import { dbFirst, dbRun, parseJsonArray } from '../db/database.js'
import { signToken, requireAuth } from '../middleware/auth.js'

const router = Router()

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many accounts created from this IP, please try again later' },
})

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later' },
})

router.post('/register', registerLimiter, async (req, res) => {
  try {
    const { email, password, name, age, gender, intent, city, bio, height, religion, interests } = req.body
    if (!email || !password || !name || age === undefined || age === null)
      return res.status(400).json({ error: 'email, password, name and age are required' })

    if (password.length < 8)
      return res.status(400).json({ error: 'Password must be at least 8 characters' })

    if (await dbFirst('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]))
      return res.status(409).json({ error: 'That email is already registered' })

    const hash = await bcrypt.hash(password, 10)
    const id   = uuid()
    const seed = Math.floor(Math.random() * 360).toString()

    await dbRun('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [id, email.toLowerCase(), hash])
    await dbRun(
      `INSERT INTO profiles (user_id, name, age, gender, intent, city, bio, height, religion, interests, avatar_seed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name.trim(), parseInt(age), gender || null, intent || null, city || null, bio || null,
       height || null, religion || null, JSON.stringify(interests || []), seed]
    )

    res.json({ token: signToken(id), userId: id })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Registration failed' })
  }
})

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).json({ error: 'Missing credentials' })

    const user = await dbFirst('SELECT id, password_hash FROM users WHERE email = ?', [email.toLowerCase()])
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: 'Invalid email or password' })

    res.json({ token: signToken(user.id), userId: user.id })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Login failed' })
  }
})

router.get('/me', requireAuth, async (req, res) => {
  try {
    const profile = await dbFirst(
      'SELECT p.*, u.email FROM profiles p JOIN users u ON u.id = p.user_id WHERE p.user_id = ?',
      [req.userId]
    )
    if (!profile) return res.status(404).json({ error: 'Profile not found' })
    profile.interests = parseJsonArray(profile.interests)
    profile.languages = parseJsonArray(profile.languages)
    profile.photos    = parseJsonArray(profile.photos)
    // intent may be a JSON array string or a legacy plain string
    try {
      const parsed = JSON.parse(profile.intent || '[]')
      profile.intent = Array.isArray(parsed) ? parsed : [parsed].filter(Boolean)
    } catch {
      profile.intent = profile.intent ? [profile.intent] : []
    }
    res.json(profile)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not fetch profile' })
  }
})

export default router
