import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    // community profile
    bio: { type: String, trim: true, maxlength: 280, default: '' },
    avatarFile: { type: String, default: null },
    avatarType: { type: String, default: null },
    listed: { type: Boolean, default: true }, // false hides the member from the directory
    bioHidden: { type: Boolean, default: false }, // set by an admin
    avatarHidden: { type: Boolean, default: false }, // set by an admin
    // faction = the segment of the latest quiz result the user submitted
    factionId: { type: Number, default: null },
    factionName: { type: String, default: null },
  },
  { timestamps: true }
)

// Usernames are unique regardless of letter case ("Arun" and "arun" collide).
userSchema.index({ username: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } })

userSchema.index({ factionId: 1 })

userSchema.methods.toPublic = function () {
  return { id: this._id, username: this.username, email: this.email, role: this.role, createdAt: this.createdAt }
}

export default mongoose.model('User', userSchema)
