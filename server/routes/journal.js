import { Router } from 'express'
import Attempt from '../models/Attempt.js'
import Entry, { MOODS } from '../models/Entry.js'
import { requireAuth } from '../middleware/auth.js'
import { promptsFor } from '../data/prompts.js'
import { dropFile, parseForm, saveImage, sendImage } from '../services/images.js'

const router = Router()
router.use(requireAuth)

const ID = /^[a-f\d]{24}$/i
const parse = parseForm(5)

function readFields(b) {
  const title = typeof b.title === 'string' ? b.title.trim() : ''
  const text = typeof b.body === 'string' ? b.body.trim() : ''
  const mood = typeof b.mood === 'string' && b.mood ? b.mood : null
  if (title.length > 120) return { error: 'The title can be at most 120 characters.' }
  if (!text) return { error: 'Write something first.' }
  if (text.length > 20000) return { error: 'Entries can be at most 20,000 characters.' }
  if (mood && !MOODS.includes(mood)) return { error: 'Unknown mood.' }
  return { title, body: text, mood }
}

router.get('/prompts', async (req, res, next) => {
  try {
    const latest = await Attempt.findOne({ user: req.user._id, submittedAt: { $ne: null } })
      .sort({ submittedAt: -1 })
      .select('result.traits')
    const traits = latest?.result?.traits?.map(({ code, name, percentile }) => ({ code, name, percentile }))
    res.json(promptsFor(traits, Math.floor(Date.now() / 86400000)))
  } catch (err) {
    next(err)
  }
})

router.get('/entries', async (req, res, next) => {
  try {
    const rows = await Entry.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(300).select('title mood body createdAt updatedAt imageFile')
    res.json({ entries: rows.map((e) => e.toSummary()) })
  } catch (err) {
    next(err)
  }
})

// Every lookup includes the owner. Nobody else, the admin included, can open an entry or its photo.
async function mine(req, res) {
  if (!ID.test(req.params.id)) {
    res.status(404).json({ error: 'Entry not found.' })
    return null
  }
  const entry = await Entry.findOne({ _id: req.params.id, user: req.user._id })
  if (!entry) res.status(404).json({ error: 'Entry not found.' })
  return entry
}

router.post('/entries', parse, async (req, res, next) => {
  try {
    const f = readFields(req.body)
    if (f.error) return res.status(400).json({ error: f.error })
    let img = null
    if (req.file) {
      img = await saveImage(req.file.buffer)
      if (!img) return res.status(400).json({ error: 'Use a JPEG, PNG, WebP or GIF image.' })
    }
    const entry = await Entry.create({ user: req.user._id, ...f, imageFile: img?.file ?? null, imageType: img?.mime ?? null })
    res.status(201).json({ entry: entry.toFull() })
  } catch (err) {
    next(err)
  }
})

router.get('/entries/:id', async (req, res, next) => {
  try {
    const entry = await mine(req, res)
    if (entry) res.json({ entry: entry.toFull() })
  } catch (err) {
    next(err)
  }
})

router.put('/entries/:id', parse, async (req, res, next) => {
  try {
    const entry = await mine(req, res)
    if (!entry) return
    const f = readFields(req.body)
    if (f.error) return res.status(400).json({ error: f.error })
    let img = null
    if (req.file) {
      img = await saveImage(req.file.buffer)
      if (!img) return res.status(400).json({ error: 'Use a JPEG, PNG, WebP or GIF image.' })
    }
    const oldFile = entry.imageFile
    Object.assign(entry, f)
    if (img) {
      entry.imageFile = img.file
      entry.imageType = img.mime
    } else if (req.body.removeImage === '1') {
      entry.imageFile = null
      entry.imageType = null
    }
    await entry.save()
    if (oldFile && oldFile !== entry.imageFile) await dropFile(oldFile)
    res.json({ entry: entry.toFull() })
  } catch (err) {
    next(err)
  }
})

router.delete('/entries/:id', async (req, res, next) => {
  try {
    const entry = await mine(req, res)
    if (!entry) return
    await Entry.deleteOne({ _id: entry._id, user: req.user._id })
    await dropFile(entry.imageFile)
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

router.get('/entries/:id/image', async (req, res, next) => {
  try {
    const entry = await mine(req, res)
    if (!entry) return
    if (!entry.imageFile) return res.status(404).json({ error: 'No photo on this entry.' })
    sendImage(res, entry.imageFile, entry.imageType)
  } catch (err) {
    next(err)
  }
})

export default router
