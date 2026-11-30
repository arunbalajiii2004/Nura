import { Router } from 'express'
import archiver from 'archiver'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import path from 'node:path'
import Attempt from '../models/Attempt.js'
import Entry from '../models/Entry.js'
import User from '../models/User.js'
import { COOKIE, requireAuth } from '../middleware/auth.js'
import { UPLOADS, dropFile } from '../services/images.js'

const router = Router()
router.use(requireAuth)

const limit = (windowMs, max, message) =>
  rateLimit({ windowMs, limit: max, keyGenerator: (req) => String(req.user._id), standardHeaders: true, legacyHeaders: false, message: { error: message } })
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' }

// A zip with one JSON file (profile, quiz attempts, journal) plus the user's own photos.
router.get('/export', limit(60 * 60 * 1000, 10, 'Too many exports. Please try again later.'), async (req, res, next) => {
  try {
    const u = req.user
    const [attempts, entries] = await Promise.all([
      Attempt.find({ user: u._id }).sort({ createdAt: 1 }),
      Entry.find({ user: u._id }).sort({ createdAt: 1 }),
    ])
    const avatarName = u.avatarFile ? `profile-picture.${EXT[u.avatarType] || 'img'}` : null
    const photoName = (e) => `photos/entry-${e._id}.${EXT[e.imageType] || 'img'}`
    const data = {
      exportedAt: new Date().toISOString(),
      profile: { username: u.username, email: u.email, bio: u.bio || '', listedInCommunity: u.listed !== false, faction: u.factionName ?? null, joined: u.createdAt, profilePicture: avatarName },
      quizAttempts: attempts.map((a) => ({ id: String(a._id), takenAt: a.createdAt, submittedAt: a.submittedAt, questionsAnswered: a.nAnswers, faction: a.segmentName, answers: a.answers, result: a.result })),
      journal: entries.map((e) => ({ id: String(e._id), writtenAt: e.createdAt, updatedAt: e.updatedAt, title: e.title, mood: e.mood, body: e.body, photo: e.imageFile ? photoName(e) : null })),
    }
    res.set({ 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="nura-data.zip"', 'Cache-Control': 'no-store' })
    const zip = archiver('zip', { zlib: { level: 6 } })
    zip.on('error', (err) => { console.error(err); res.destroy() })
    zip.pipe(res)
    zip.append(JSON.stringify(data, null, 2), { name: 'nura-data.json' })
    if (avatarName) zip.file(path.join(UPLOADS, path.basename(u.avatarFile)), { name: avatarName })
    for (const e of entries) if (e.imageFile) zip.file(path.join(UPLOADS, path.basename(e.imageFile)), { name: photoName(e) })
    await zip.finalize()
  } catch (err) {
    next(err)
  }
})

// Permanently removes the account and everything attached to it, including photo files on disk.
router.delete('/', limit(15 * 60 * 1000, 10, 'Too many attempts. Please try again in a few minutes.'), async (req, res, next) => {
  try {
    const u = req.user
    if (u.role === 'admin') return res.status(403).json({ error: 'The admin account cannot be deleted here.' })
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    if (!(await bcrypt.compare(password, u.passwordHash))) return res.status(401).json({ error: 'Incorrect password.' })

    const entries = await Entry.find({ user: u._id }).select('imageFile')
    await Promise.all(entries.map((e) => dropFile(e.imageFile)))
    await dropFile(u.avatarFile)
    await Entry.deleteMany({ user: u._id })
    await Attempt.deleteMany({ user: u._id })
    await User.deleteOne({ _id: u._id })
    res.clearCookie(COOKIE)
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

export default router
