import Attempt from '../models/Attempt.js'
import User from '../models/User.js'

// Users who submitted a result before factions existed get one from their latest submission.
// It only fills in missing factions and never overwrites an existing one.
export async function backfillFactions() {
  const rows = await Attempt.find({ submittedAt: { $ne: null } }).sort({ submittedAt: -1 }).select('user segmentId segmentName')
  const seen = new Set()
  let filled = 0
  for (const a of rows) {
    const key = String(a.user)
    if (seen.has(key)) continue
    seen.add(key)
    const r = await User.updateOne({ _id: a.user, factionId: null }, { factionId: a.segmentId, factionName: a.segmentName })
    filled += r.modifiedCount || 0
  }
  if (filled) console.log(`Assigned factions to ${filled} existing user(s).`)
}
