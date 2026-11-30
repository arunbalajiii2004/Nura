import bcrypt from 'bcryptjs'
import User from './models/User.js'

// Creates the admin account once, from .env. It never promotes an existing user.
export async function seedAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_USERNAME = 'admin' } = process.env
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.log('ADMIN_EMAIL / ADMIN_PASSWORD not set: skipping admin seed.')
    return
  }
  const email = ADMIN_EMAIL.trim().toLowerCase()
  const existing = await User.findOne({ email })
  if (existing) {
    if (existing.role !== 'admin') console.warn(`${email} exists but is not an admin. Use a different ADMIN_EMAIL.`)
    return
  }
  await User.create({ username: ADMIN_USERNAME, email, passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: 'admin' })
  console.log(`Admin account created for ${email}`)
}
