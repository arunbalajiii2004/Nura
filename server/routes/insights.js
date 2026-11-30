import { Router } from 'express'
import Attempt from '../models/Attempt.js'
import Entry from '../models/Entry.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)
const DAY = 24 * 60 * 60 * 1000

// Everything here belongs to the signed-in user only: their submitted results and the moods on their own entries.
// Journal text and photos are never part of this response.
router.get('/', async (req, res, next) => {
  try {
    const user = req.user._id
    const now = Date.now()
    const [subs, moods, total, recent] = await Promise.all([
      Attempt.find({ user, submittedAt: { $ne: null } }).sort({ submittedAt: 1 }).limit(50).select('submittedAt segmentName nAnswers result.traits'),
      Entry.find({ user, mood: { $ne: null }, createdAt: { $gte: new Date(now - 84 * DAY) } }).sort({ createdAt: 1 }).limit(1000).select('mood createdAt'),
      Entry.countDocuments({ user }),
      Entry.countDocuments({ user, createdAt: { $gte: new Date(now - 30 * DAY) } }),
    ])
    res.json({
      submissions: subs.map((a) => ({
        id: a._id,
        submittedAt: a.submittedAt,
        segmentName: a.segmentName,
        nAnswers: a.nAnswers,
        traits: (a.result?.traits || []).map(({ code, name, score, lo, hi }) => ({ code, name, score, lo, hi })),
      })),
      moods: moods.map((e) => ({ mood: e.mood, createdAt: e.createdAt })),
      entries: { total, last30Days: recent },
    })
  } catch (err) {
    next(err)
  }
})

export default router
