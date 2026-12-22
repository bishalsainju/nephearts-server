import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { initDb } from '../db/database.js'
import authRoutes     from '../routes/auth.js'
import profileRoutes  from '../routes/profiles.js'
import discoverRoutes from '../routes/discover.js'
import likesRoutes    from '../routes/likes.js'
import matchesRoutes  from '../routes/matches.js'
import messagesRoutes from '../routes/messages.js'
import usersRoutes    from '../routes/users.js'

const app = express()

// Trust Vercel's edge proxy so req.ip reflects the real client IP (X-Forwarded-For),
// not the proxy's — required for per-user rate limiting to work correctly.
app.set('trust proxy', 1)

app.use(cors({ origin: '*' }))
app.use(express.json())

let dbReady = false
app.use(async (req, res, next) => {
  if (!dbReady) { await initDb(); dbReady = true }
  next()
})

app.use('/api/auth',     authRoutes)
app.use('/api/profiles', profileRoutes)
app.use('/api/discover', discoverRoutes)
app.use('/api/likes',    likesRoutes)
app.use('/api/matches',  matchesRoutes)
app.use('/api/messages', messagesRoutes)
app.use('/api/users',    usersRoutes)
app.get('/api/health',   (_, res) => res.json({ ok: true }))

if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  const PORT = process.env.PORT || 3001
  initDb().then(() => {
    app.listen(PORT, () => console.log(`API → http://localhost:${PORT}/api/health`))
  })
}

export default app
