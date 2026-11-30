import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import multer from 'multer'

// Uploaded images (journal photos and profile pictures) live in a private folder and are only
// ever served through owner- or member-checked routes, never as public static files.
export const UPLOADS = path.resolve(process.env.UPLOAD_DIR || 'uploads')
await fs.mkdir(UPLOADS, { recursive: true })

// The file type comes from the file's own first bytes, never from its name or the browser's claim.
export function sniff(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' }
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' }
  if (b.length > 12 && ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('latin1'))) return { ext: 'gif', mime: 'image/gif' }
  if (b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return { ext: 'webp', mime: 'image/webp' }
  return null
}

export async function saveImage(buf) {
  const type = sniff(buf)
  if (!type) return null
  const file = crypto.randomBytes(16).toString('hex') + '.' + type.ext
  await fs.writeFile(path.join(UPLOADS, file), buf)
  return { file, mime: type.mime }
}

export const dropFile = (file) => (file ? fs.unlink(path.join(UPLOADS, path.basename(file))).catch(() => {}) : undefined)

export function parseForm(maxMb) {
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: maxMb * 1024 * 1024, files: 1, fields: 8 } })
  return (req, res, next) =>
    upload.single('image')(req, res, (err) => {
      if (!err) return next()
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: `Image must be ${maxMb} MB or smaller.` })
      res.status(400).json({ error: 'Could not read that upload.' })
    })
}

export function sendImage(res, file, mime) {
  res.set({ 'Content-Type': mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=300' })
  res.sendFile(path.join(UPLOADS, path.basename(file)))
}
