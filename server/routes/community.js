import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { sendImage } from '../services/images.js'
import { getSegments } from '../services/model.js'

const router = Router()
router.use(requireAuth)
router.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 240,
    keyGenerator: (req) => String(req.user._id),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down a little.' },
  })
)

const USERNAME = /^[a-zA-Z0-9_]{3,24}$/
const FIELDS = 'username bio avatarFile avatarHidden bioHidden factionId factionName createdAt updatedAt'
// Only normal users who chose to be listed. The admin account and unlisted members never appear to others.
const visible = { role: 'user', listed: { $ne: false } }

// What other members may see: username, bio, picture and faction. Never scores, quiz history or journals.
const view = (u) => ({
  username: u.username,
  bio: u.bioHidden ? '' : u.bio || '',
  hasAvatar: Boolean(u.avatarFile) && !u.avatarHidden,
  factionId: u.factionId ?? null,
  factionName: u.factionName ?? null,
  joinedAt: u.createdAt,
  version: u.updatedAt ? new Date(u.updatedAt).getTime() : 0,
})

router.get('/factions', async (req, res, next) => {
  try {
    const segments = await getSegments()
    const counts = await Promise.all(segments.map((s) => User.countDocuments({ ...visible, factionId: s.id })))
    res.json({ factions: segments.map((s, i) => ({ ...s, members: counts[i] })), me: req.user.factionId ?? null })
  } catch (err) {
    next(err)
  }
})

router.get('/factions/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const faction = (await getSegments()).find((s) => s.id === id)
    if (!Number.isInteger(id) || !faction) return res.status(404).json({ error: 'Faction not found.' })
    const rows = await User.find({ ...visible, factionId: id }).sort({ username: 1 }).collation({ locale: 'en' }).limit(100).select(FIELDS)
    res.json({ faction, members: rows.map(view), mine: req.user.factionId === id })
  } catch (err) {
    next(err)
  }
})

router.get('/members', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 24) : ''
    const filter = q ? { ...visible, username: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') } : visible
    const rows = await User.find(filter).sort({ username: 1 }).collation({ locale: 'en' }).limit(60).select(FIELDS)
    res.json({ members: rows.map(view) })
  } catch (err) {
    next(err)
  }
})

async function findMember(req, res) {
  const name = req.params.username
  const u = USERNAME.test(name) ? await User.findOne({ username: name }).collation({ locale: 'en', strength: 2 }) : null
  const self = Boolean(u) && String(u._id) === String(req.user._id)
  if (!u || (!self && (u.role !== 'user' || u.listed === false))) {
    res.status(404).json({ error: 'Member not found.' })
    return null
  }
  return { u, self }
}

router.get('/members/:username', async (req, res, next) => {
  try {
    const m = await findMember(req, res)
    if (m) res.json({ member: view(m.u), self: m.self })
  } catch (err) {
    next(err)
  }
})

router.get('/members/:username/avatar', async (req, res, next) => {
  try {
    const m = await findMember(req, res)
    if (!m) return
    if (!m.u.avatarFile || (m.u.avatarHidden && !m.self)) return res.status(404).json({ error: 'No picture.' })
    sendImage(res, m.u.avatarFile, m.u.avatarType)
  } catch (err) {
    next(err)
  }
})

export default router
