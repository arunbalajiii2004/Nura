import 'dotenv/config'
import express from 'express'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
import authRoutes from './routes/auth.js'
import quizRoutes from './routes/quiz.js'
import journalRoutes from './routes/journal.js'
import communityRoutes from './routes/community.js'
import profileRoutes from './routes/profile.js'
import insightsRoutes from './routes/insights.js'
import accountRoutes from './routes/account.js'
import adminRoutes from './routes/admin.js'
import { backfillFactions } from './services/factions.js'
import { seedAdmin } from './seedAdmin.js'

const { MONGO_URI = 'mongodb://127.0.0.1:27017/nura', JWT_SECRET, PORT = 5000 } = process.env
if (!JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set it.')
  process.exit(1)
}

const app = express()
app.use(express.json({ limit: '10kb' }))
app.use(cookieParser())

app.use('/api/auth', authRoutes)
app.use('/api/quiz', quizRoutes)
app.use('/api/journal', journalRoutes)
app.use('/api/community', communityRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/insights', insightsRoutes)
app.use('/api/account', accountRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.expose) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'Something went wrong. Please try again.' })
})

await mongoose.connect(MONGO_URI)
await seedAdmin()
await backfillFactions()
app.listen(PORT, () => console.log(`Nura API listening on http://localhost:${PORT}`))
