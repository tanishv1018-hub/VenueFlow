import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['organizer', 'attendee'], required: true }
}, { timestamps: true });
export const User = mongoose.model('User', userSchema);
