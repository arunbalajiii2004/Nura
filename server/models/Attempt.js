import mongoose from 'mongoose'

// One run of the quiz. A user can have many; the ones with submittedAt set are the results they chose to submit.
const attemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    answers: [{ _id: false, item: String, value: Number }],
    result: { type: mongoose.Schema.Types.Mixed, required: true },
    // copied out of result so lists and the admin view do not have to load the whole result
    nAnswers: Number,
    segmentId: Number,
    segmentName: String,
    confident: Boolean,
    submittedAt: { type: Date, default: null },
  },
  { timestamps: true }
)
attemptSchema.index({ user: 1, createdAt: -1 })
attemptSchema.index({ submittedAt: -1 })

attemptSchema.methods.toSummary = function () {
  return {
    id: this._id,
    createdAt: this.createdAt,
    nAnswers: this.nAnswers,
    segmentName: this.segmentName,
    confident: this.confident,
    submittedAt: this.submittedAt,
  }
}
attemptSchema.methods.toFull = function () {
  return { ...this.toSummary(), result: this.result }
}

export default mongoose.model('Attempt', attemptSchema)
