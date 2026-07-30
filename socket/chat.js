import { verifyToken } from '../middleware/auth.js'
import { dbRun } from '../db/database.js'
import { v4 as uuid } from 'uuid'

function matchKey(a, b) { return [a, b].sort().join(':') }

export function setupSocket(io) {
  io.use((socket, next) => {
    const payload = verifyToken(socket.handshake.auth?.token)
    if (!payload) return next(new Error('Unauthorized'))
    socket.userId = payload.sub
    next()
  })

  io.on('connection', (socket) => {
    const me = socket.userId
    socket.join(`user:${me}`)
    socket.broadcast.emit('user:online', me)

    socket.on('chat:join',  (otherId) => socket.join(matchKey(me, otherId)))
    socket.on('chat:leave', (otherId) => socket.leave(matchKey(me, otherId)))

    socket.on('chat:send', async ({ to, content }) => {
      if (!to || !content?.trim()) return
      const key        = matchKey(me, to)
      const id         = uuid()
      const created_at = Math.floor(Date.now() / 1000)
      try {
        await dbRun(
          'INSERT INTO messages (id, match_key, sender_id, content, created_at) VALUES (?, ?, ?, ?, ?)',
          [id, key, me, content.trim(), created_at]
        )
        io.to(key).emit('chat:message', { id, sender_id: me, content: content.trim(), created_at })
      } catch (err) {
        console.error('chat:send error', err)
      }
    })

    socket.on('chat:typing', ({ to }) => {
      if (to) socket.to(matchKey(me, to)).emit('chat:typing', { from: me })
    })

    socket.on('disconnect', () => {
      socket.broadcast.emit('user:offline', me)
    })
  })
}
