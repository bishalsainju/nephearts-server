import 'dotenv/config'
import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import { initDb } from './db/database.js'
import authRoutes     from './routes/auth.js'
import profileRoutes  from './routes/profiles.js'
import discoverRoutes from './routes/discover.js'
import likesRoutes    from './routes/likes.js'
import matchesRoutes  from './routes/matches.js'
import messagesRoutes from './routes/messages.js'
import statsRoutes    from './routes/stats.js'
import usersRoutes    from './routes/users.js'
import { setupSocket } from './socket/chat.js'

async function main() {
  await initDb()

  const app        = express()
  const httpServer = createServer(app)
  const io         = new Server(httpServer, {
    cors: { origin: ['http://localhost:5173', 'http://localhost:4173'], credentials: true },
  })

  app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:4173'], credentials: true }))
  app.use(express.json())

  app.use('/api/auth',     authRoutes)
  app.use('/api/profiles', profileRoutes)
  app.use('/api/discover', discoverRoutes)
  app.use('/api/likes',    likesRoutes)
  app.use('/api/matches',  matchesRoutes)
  app.use('/api/messages', messagesRoutes)
  app.use('/api/stats',    statsRoutes)
  app.use('/api/users',    usersRoutes)
  app.get('/api/health', (_, res) => res.json({ ok: true }))

  setupSocket(io)

  const PORT = process.env.PORT || 3001
  httpServer.listen(PORT, () => {
    console.log(`\n  NepHearts API  →  http://localhost:${PORT}/api/health`)
    console.log(`  Socket.io      →  ws://localhost:${PORT}\n`)
  })
}

main().catch(err => { console.error(err); process.exit(1) })
