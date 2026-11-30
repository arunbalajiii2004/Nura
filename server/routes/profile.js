import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { dropFile, parseForm, saveImage } from '../services/images.js'

const router = Router()
router.use(requireAuth)
const parse = parseForm(2)
const USERNAME = /^[a-zA-Z0-9_]{3,24}$/

const mine = (u) => ({
  username: u.username,
  email: u.email,
  bio: u.bio || '',
  hasAvatar: Boolean(u.avatarFile),
  listed: u.listed !== false,
  factionId: u.factionId ?? null,
  factionName: u.factionName ?? null,
  bioHidden: Boolean(u.bioHidden),
  avatarHidden: Boolean(u.avatarHidden),
  version: u.updatedAt ? new Date(u.updatedAt).getTime() : 0,
})

router.get('/', (req, res) => res.json({ profile: mine(req.user) }))

router.put('/', parse, async (req, res, next) => {
  try {
    const u = req.user
    const b = req.body
    const username = typeof b.username === 'string' ? b.username.trim() : u.username
    const bio = typeof b.bio === 'string' ? b.bio.trim() : u.bio
    if (!USERNAME.test(username)) return res.status(400).json({ error: 'Username must be 3 to 24 characters: letters, numbers or underscores.' })
    if (bio.length > 280) return res.status(400).json({ error: 'Your bio can be at most 280 characters.' })

    let img = null
    if (req.file) {
      img = await saveImage(req.file.buffer)
      if (!img) return res.status(400).json({ error: 'Use a JPEG, PNG, WebP or GIF image.' })
    }
    const oldFile = u.avatarFile
    u.username = username
    u.bio = bio
    if (b.listed === 'true' || b.listed === 'false') u.listed = b.listed === 'true'
    if (img) {
      u.avatarFile = img.file
      u.avatarType = img.mime
    } else if (b.removeImage === '1') {
      u.avatarFile = null
      u.avatarType = null
    }
    await u.save()
    if (oldFile && oldFile !== u.avatarFile) await dropFile(oldFile)
    res.json({ profile: mine(u) })
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'That username is already taken.' })
    next(err)
  }
})

export default router
