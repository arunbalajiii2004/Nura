import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import Attempt from '../models/Attempt.js'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { modelCall } from '../services/model.js'

const router = Router()
router.use(requireAuth)

const ID = /^[a-f\d]{24}$/i
const perUser = (limit) =>
  rateLimit({
    windowMs: 60 * 1000,
    limit,
    keyGenerator: (req) => String(req.user._id),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down a little.' },
  })

// Only item and a 1-5 integer are ever forwarded to the model service.
function cleanAnswers(body) {
  const list = Array.isArray(body?.answers) ? body.answers : null
  if (!list || list.length > 100) return null
  const out = []
  for (const a of list) {
    if (!a || typeof a.item !== 'string' || !Number.isInteger(a.value) || a.value < 1 || a.value > 5) return null
    out.push({ item: a.item.slice(0, 20), value: a.value })
  }
  return out
}

let configCache = null
router.get('/config', async (req, res, next) => {
  try {
    if (!configCache) {
      const c = await modelCall('/api/config')
      configCache = {
        traits: c.traits,
        scale: c.scale,
        limits: c.limits,
        stopping: c.stopping,
        intervals: c.intervals,
        segments: c.segments.map(({ id, name, description, high, low, share }) => ({ id, name, description, high, low, share })),
      }
    }
    res.json(configCache)
  } catch (err) {
    next(err)
  }
})

// Stateless: the browser sends every answer so far, the model returns the live estimate and the next question.
router.post('/step', perUser(300), async (req, res, next) => {
  try {
    const answers = cleanAnswers(req.body)
    if (!answers) return res.status(400).json({ error: 'Invalid answers.' })
    res.json(await modelCall('/api/nura/step', { answers }))
  } catch (err) {
    next(err)
  }
})

router.post('/attempts', perUser(30), async (req, res, next) => {
  try {
    const answers = cleanAnswers(req.body)
    if (!answers) return res.status(400).json({ error: 'Invalid answers.' })
    const result = await modelCall('/api/nura/result', { answers })
    const { id, name, description, high, low, share } = result.segment
    result.segment = { id, name, description, high, low, share } // marketing notes stay server-side
    const attempt = await Attempt.create({
      user: req.user._id,
      answers,
      result,
      nAnswers: result.n_answers,
      segmentId: id,
      segmentName: name,
      confident: result.confident,
    })
    res.status(201).json({ attempt: attempt.toFull() })
  } catch (err) {
    next(err)
  }
})

router.get('/attempts', async (req, res, next) => {
  try {
    const rows = await Attempt.find({ user: req.user._id }).sort({ createdAt: -1 }).select('-result -answers')
    res.json({ attempts: rows.map((a) => a.toSummary()) })
  } catch (err) {
    next(err)
  }
})

// Every lookup includes the owner, so one user can never open another user's attempt.
async function mine(req, res) {
  if (!ID.test(req.params.id)) {
    res.status(404).json({ error: 'Attempt not found.' })
    return null
  }
  const attempt = await Attempt.findOne({ _id: req.params.id, user: req.user._id })
  if (!attempt) res.status(404).json({ error: 'Attempt not found.' })
  return attempt
}

router.get('/attempts/:id', async (req, res, next) => {
  try {
    const attempt = await mine(req, res)
    if (attempt) res.json({ attempt: attempt.toFull() })
  } catch (err) {
    next(err)
  }
})

router.post('/attempts/:id/submit', async (req, res, next) => {
  try {
    const attempt = await mine(req, res)
    if (!attempt) return
    if (!attempt.submittedAt) {
      attempt.submittedAt = new Date()
      await attempt.save()
      // the latest submission decides the faction
      await User.updateOne({ _id: req.user._id }, { factionId: attempt.segmentId, factionName: attempt.segmentName })
    }
    res.json({ attempt: attempt.toFull() })
  } catch (err) {
    next(err)
  }
})

router.delete('/attempts/:id', async (req, res, next) => {
  try {
    const attempt = await mine(req, res)
    if (!attempt) return
    if (attempt.submittedAt) return res.status(409).json({ error: 'A submitted result cannot be deleted.' })
    await Attempt.deleteOne({ _id: attempt._id, user: req.user._id })
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

export default router
