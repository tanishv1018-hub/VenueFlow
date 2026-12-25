import mongoose from 'mongoose';
const venueSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 100 },
  location: { type: String, required: true, maxlength: 160 },
  capacity: { type: Number, required: true, min: 1, max: 500 },
  description: { type: String, maxlength: 500, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
export const Venue = mongoose.model('Venue', venueSchema);
