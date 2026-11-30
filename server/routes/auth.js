import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import User from '../models/User.js'
import { COOKIE, requireAuth, setSession } from '../middleware/auth.js'

const router = Router()
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME = /^[a-zA-Z0-9_]{3,24}$/
const DUMMY_HASH = bcrypt.hashSync('nura-dummy-password', 12) // keeps login timing similar for unknown emails

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in a few minutes.' },
})

const clean = (v) => (typeof v === 'string' ? v.trim() : '')

router.post('/signup', limiter, async (req, res, next) => {
  try {
    const username = clean(req.body.username)
    const email = clean(req.body.email).toLowerCase()
    const password = typeof req.body.password === 'string' ? req.body.password : ''

    if (!USERNAME.test(username)) return res.status(400).json({ error: 'Username must be 3 to 24 characters: letters, numbers or underscores.' })
    if (!EMAIL.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' })
    if (password.length < 8 || password.length > 72) return res.status(400).json({ error: 'Password must be 8 to 72 characters.' })

    // Role is never read from the request: every signup is a normal user.
    const user = await User.create({ username, email, passwordHash: await bcrypt.hash(password, 12), role: 'user' })
    setSession(res, user)
    res.status(201).json({ user: user.toPublic() })
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'That email or username is already taken.' })
    next(err)
  }
})

router.post('/login', limiter, async (req, res, next) => {
  try {
    const email = clean(req.body.email).toLowerCase()
    const password = typeof req.body.password === 'string' ? req.body.password : ''
    const user = email ? await User.findOne({ email }) : null
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH)
    if (!user || !ok) return res.status(401).json({ error: 'Incorrect email or password.' })
    setSession(res, user)
    res.json({ user: user.toPublic() })
  } catch (err) {
    next(err)
  }
})

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE)
  res.json({ ok: true })
})

router.get('/me', requireAuth, (req, res) => res.json({ user: req.user.toPublic() }))

export default router
