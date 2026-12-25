import { Router } from 'express';
import { Venue } from '../models/Venue.js';
import { Event } from '../models/Event.js';
import { requireRole } from '../middleware/auth.js';
import { integerField, objectId, stringField, MAX_CAPACITY } from '../services/validation.js';
import { publicVenue } from '../services/serializers.js';
import { requireCondition } from '../services/errors.js';

export const venuesRouter = Router();
venuesRouter.get('/', async (req, res) => {
  const venues = await Venue.find().sort({ name: 1, _id: 1 });
  res.json({ venues: venues.map(publicVenue) });
});

venuesRouter.post('/', requireRole('organizer'), async (req, res) => {
  const body = req.body ?? {};
  const venue = await Venue.create({
    name: stringField(body.name, 'Venue name', 2, 100),
    location: stringField(body.location, 'Location', 2, 160),
    description: stringField(body.description ?? '', 'Description', 0, 500),
    capacity: integerField(body.capacity, 'Capacity', 1, MAX_CAPACITY),
    createdBy: req.user.id
  });
  res.status(201).json({ venue: publicVenue(venue) });
});

venuesRouter.get('/:id/schedule', async (req, res) => {
  const id = objectId(req.params.id, 'venue ID');
  requireCondition(await Venue.exists({ _id: id }), 404, 'Venue not found.', 'NOT_FOUND');
  const events = await Event.find({ venue: id, status: 'published', endsAt: { $gte: new Date() } })
    .select('name startsAt endsAt').sort({ startsAt: 1 }).limit(200);
  res.json({ schedule: events.map(event => ({
    id: String(event._id), name: event.name, startsAt: event.startsAt, endsAt: event.endsAt
  })) });
});
