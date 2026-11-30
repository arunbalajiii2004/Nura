import { Router } from 'express'
import Attempt from '../models/Attempt.js'
import User from '../models/User.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { sendImage } from '../services/images.js'
import { getSegments } from '../services/model.js'

// Everything the admin can see is here. Journal entries and their photos are deliberately not reachable from this file:
// no route reads the Entry model at all, so there is nothing to leak.
const router = Router()
router.use(requireAuth, requireAdmin)

const ID = /^[a-f\d]{24}$/i
const DAY = 24 * 60 * 60 * 1000
const CODES = ['EXT', 'EST', 'AGR', 'CSN', 'OPN']
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const score = (a, code) => a.result?.traits?.find((t) => t.code === code)?.score ?? null
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)

router.get('/overview', async (req, res, next) => {
  try {
    const users = await User.find({ role: 'user' }).select('factionId factionName')
    const ids = new Set(users.map((u) => String(u._id)))
    const all = await Attempt.find({}).sort({ submittedAt: -1 }).limit(20000).select('user submittedAt nAnswers confident result.traits')
    const attempts = all.filter((a) => ids.has(String(a.user)))
    const submitted = attempts.filter((a) => a.submittedAt)

    const latest = new Map() // each user's most recent submitted result
    for (const a of submitted) if (!latest.has(String(a.user))) latest.set(String(a.user), a)

    let segments = null
    try { segments = await getSegments() } catch { /* model service down: fall back to the names stored on users */ }
    const counts = new Map()
    for (const u of users) if (u.factionId != null) counts.set(u.factionId, (counts.get(u.factionId) || 0) + 1)
    const names = new Map(segments ? segments.map((s) => [s.id, s.name]) : users.filter((u) => u.factionId != null).map((u) => [u.factionId, u.factionName]))
    const factions = [...names.entries()].sort((a, b) => a[0] - b[0]).map(([id, name]) => ({ id, name, count: counts.get(id) || 0 }))

    const traits = CODES.map((code) => {
      const scores = [...latest.values()].map((a) => score(a, code)).filter((v) => v != null)
      const bins = Array(8).fill(0)
      for (const s of scores) bins[Math.min(7, Math.max(0, Math.floor((s - 1) / 0.5)))] += 1
      const name = [...latest.values()].map((a) => a.result?.traits?.find((t) => t.code === code)?.name).find(Boolean) || code
      return { code, name, n: scores.length, mean: mean(scores), bins }
    })

    const since = Date.now() - 30 * DAY
    res.json({
      totals: {
        users: users.length,
        usersWithSubmission: latest.size,
        attempts: attempts.length,
        submissions: submitted.length,
        avgQuestions: mean(attempts.map((a) => a.nAnswers).filter((n) => n != null)),
        confidentShare: attempts.length ? attempts.filter((a) => a.confident).length / attempts.length : null,
      },
      factions,
      traits,
      submissionTimes: submitted.filter((a) => new Date(a.submittedAt).getTime() >= since).map((a) => a.submittedAt),
    })
  } catch (err) {
    next(err)
  }
})

router.get('/users', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 40) : ''
    const re = q ? new RegExp(escapeRe(q), 'i') : null
    const filter = { role: 'user', ...(re ? { $or: [{ username: re }, { email: re }] } : {}) }
    const [rows, attempts] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).limit(200),
      Attempt.find({}).select('user submittedAt'),
    ])
    const stats = new Map()
    for (const a of attempts) {
      const s = stats.get(String(a.user)) || { attempts: 0, submissions: 0, last: null }
      s.attempts += 1
      if (a.submittedAt) {
        s.submissions += 1
        if (!s.last || a.submittedAt > s.last) s.last = a.submittedAt
      }
      stats.set(String(a.user), s)
    }
    res.json({
      users: rows.map((u) => {
        const s = stats.get(String(u._id)) || { attempts: 0, submissions: 0, last: null }
        return {
          id: u._id,
          username: u.username,
          email: u.email,
          joinedAt: u.createdAt,
          factionName: u.factionName ?? null,
          listed: u.listed !== false,
          bio: u.bio || '',
          hasAvatar: Boolean(u.avatarFile),
          bioHidden: Boolean(u.bioHidden),
          avatarHidden: Boolean(u.avatarHidden),
          attempts: s.attempts,
          submissions: s.submissions,
          lastSubmittedAt: s.last,
        }
      }),
    })
  } catch (err) {
    next(err)
  }
})

async function submissionRows(userId, limit) {
  const filter = { submittedAt: { $ne: null }, ...(userId && ID.test(userId) ? { user: userId } : {}) }
  const [rows, users] = await Promise.all([
    Attempt.find(filter).sort({ submittedAt: -1 }).limit(limit).select('user submittedAt segmentName nAnswers confident result.traits'),
    User.find({}).select('username'),
  ])
  const name = new Map(users.map((u) => [String(u._id), u.username]))
  return rows.map((a) => ({
    id: a._id,
    submittedAt: a.submittedAt,
    username: name.get(String(a.user)) || '(deleted)',
    segmentName: a.segmentName,
    nAnswers: a.nAnswers,
    confident: Boolean(a.confident),
    scores: Object.fromEntries(CODES.map((c) => [c, score(a, c)])),
  }))
}

router.get('/submissions', async (req, res, next) => {
  try {
    res.json({ submissions: await submissionRows(req.query.user, 300) })
  } catch (err) {
    next(err)
  }
})

// Cells that start with = + - @ are prefixed so a spreadsheet never treats them as formulas.
const cell = (v) => {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

router.get('/submissions.csv', async (req, res, next) => {
  try {
    const rows = await submissionRows(req.query.user, 5000)
    const lines = [['submitted_at', 'username', 'faction', 'questions', 'confident', ...CODES].join(',')]
    for (const r of rows) {
      lines.push([new Date(r.submittedAt).toISOString(), r.username, r.segmentName, r.nAnswers, r.confident, ...CODES.map((c) => (r.scores[c] == null ? '' : r.scores[c].toFixed(2)))].map(cell).join(','))
    }
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="nura-submissions.csv"', 'Cache-Control': 'no-store' })
    res.send('\uFEFF' + lines.join('\r\n') + '\r\n')
  } catch (err) {
    next(err)
  }
})

async function normalUser(req, res) {
  if (!ID.test(req.params.id)) {
    res.status(404).json({ error: 'User not found.' })
    return null
  }
  const u = await User.findOne({ _id: req.params.id, role: 'user' })
  if (!u) res.status(404).json({ error: 'User not found.' })
  return u
}

// Hide or show a member's picture or bio in the community. The member's own view is unchanged and they are told in Settings.
router.patch('/users/:id/moderation', async (req, res, next) => {
  try {
    const u = await normalUser(req, res)
    if (!u) return
    const { bioHidden, avatarHidden } = req.body || {}
    const ok = (v) => v === undefined || typeof v === 'boolean'
    if (!ok(bioHidden) || !ok(avatarHidden) || (bioHidden === undefined && avatarHidden === undefined)) {
      return res.status(400).json({ error: 'Send bioHidden and/or avatarHidden as true or false.' })
    }
    if (bioHidden !== undefined) u.bioHidden = bioHidden
    if (avatarHidden !== undefined) u.avatarHidden = avatarHidden
    await u.save()
    res.json({ id: u._id, bioHidden: Boolean(u.bioHidden), avatarHidden: Boolean(u.avatarHidden) })
  } catch (err) {
    next(err)
  }
})

// The admin has to see a picture to judge it, even one that is currently hidden from members.
router.get('/users/:id/avatar', async (req, res, next) => {
  try {
    const u = await normalUser(req, res)
    if (!u) return
    if (!u.avatarFile) return res.status(404).json({ error: 'No picture.' })
    sendImage(res, u.avatarFile, u.avatarType)
  } catch (err) {
    next(err)
  }
})

export default router
