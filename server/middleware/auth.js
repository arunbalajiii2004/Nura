import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export const COOKIE = 'nura_token'
const WEEK = 7 * 24 * 60 * 60 * 1000

export function setSession(res, user) {
  const token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '7d' })
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: WEEK,
  })
}

// The role is always read from the database, never trusted from the token.
export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies[COOKIE]
    if (!token) return res.status(401).json({ error: 'Please sign in.' })
    const { sub } = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(sub)
    if (!user) return res.status(401).json({ error: 'Please sign in.' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ error: 'Please sign in.' })
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role === 'admin') return next()
  res.status(403).json({ error: 'Admins only.' })
}
