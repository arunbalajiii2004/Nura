import mongoose from 'mongoose'

// Keep in sync with client/src/moods.js
export const MOODS = ['Happy', 'Calm', 'Tired', 'Anxious', 'Low']

const entrySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, trim: true, maxlength: 120, default: '' },
    body: { type: String, required: true, maxlength: 20000 },
    mood: { type: String, enum: [...MOODS, null], default: null },
    imageFile: { type: String, default: null }, // random name inside the private uploads folder
    imageType: { type: String, default: null },
  },
  { timestamps: true }
)
entrySchema.index({ user: 1, createdAt: -1 })

entrySchema.methods.toSummary = function () {
  return {
    id: this._id,
    title: this.title,
    mood: this.mood,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
    excerpt: this.body.length > 180 ? this.body.slice(0, 180) + '...' : this.body,
    hasImage: Boolean(this.imageFile),
  }
}
entrySchema.methods.toFull = function () {
  return { ...this.toSummary(), body: this.body }
}

export default mongoose.model('Entry', entrySchema)
