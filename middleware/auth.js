import jwt from 'jsonwebtoken'

const SECRET = process.env.JWT_SECRET || 'nephearts-dev-secret-change-in-prod'

export function signToken(userId) {
  return jwt.sign({ sub: userId }, SECRET, { expiresIn: '30d' })
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' })
  try {
    const payload = jwt.verify(header.slice(7), SECRET)
    req.userId = payload.sub
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}

export function verifyToken(token) {
  try { return jwt.verify(token, SECRET) } catch { return null }
}
