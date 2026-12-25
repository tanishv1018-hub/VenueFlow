import mongoose from 'mongoose';
import { CATEGORIES } from '../services/validation.js';

const registrationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  token: { type: String, required: true },
  registeredAt: { type: Date, required: true },
  checkedInAt: { type: Date, default: null }
}, { _id: false });

const eventSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 100 },
  description: { type: String, maxlength: 1500, default: '' },
  category: { type: String, enum: CATEGORIES, required: true },
  venue: { type: mongoose.Schema.Types.ObjectId, ref: 'Venue', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  reservationSlots: { type: [Date], required: true },
  capacity: { type: Number, required: true, min: 1, max: 500 },
  status: { type: String, enum: ['published', 'cancelled'], default: 'published' },
  registrations: { type: [registrationSchema], default: [] }
}, { timestamps: true });

// Every half-hour occupied by a published event is unique for that venue.
// MongoDB enforces the constraint even when two requests arrive concurrently.
eventSchema.index({ venue: 1, reservationSlots: 1 }, {
  unique: true,
  partialFilterExpression: { status: 'published' },
  name: 'unique_active_venue_slot'
});
eventSchema.index({ startsAt: 1, status: 1 });
eventSchema.index({ owner: 1, startsAt: 1 });
eventSchema.index({ 'registrations.userId': 1 });
export const Event = mongoose.model('Event', eventSchema);
