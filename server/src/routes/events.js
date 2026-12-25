import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { Event } from '../models/Event.js';
import { Venue } from '../models/Venue.js';
import { requireRole } from '../middleware/auth.js';
import { requireCondition, HttpError } from '../services/errors.js';
import { objectId, makeSlots, integerField, eventMetadata, ticketCode } from '../services/validation.js';
import { eventView, attendeeView } from '../services/serializers.js';

export const eventsRouter = Router();
const organizer = requireRole('organizer');
const attendee = requireRole('attendee');
const withVenue = query => query.populate('venue');

async function findEvent(id) {
  const event = await withVenue(Event.findById(id));
  requireCondition(event, 404, 'Event not found.', 'NOT_FOUND');
  return event;
}
function assertOwner(event, user) {
  requireCondition(String(event.owner) === user.id, 403, 'Only the event organizer can manage this event.', 'FORBIDDEN');
}

eventsRouter.get('/', async (req, res) => {
  const mode = req.query.mode ?? 'discover';
  requireCondition(['discover', 'mine', 'tickets'].includes(mode), 400, 'Invalid event list mode.', 'VALIDATION_ERROR');
  let filter = { status: 'published', endsAt: { $gte: new Date() } };
  if (mode === 'mine') filter = { owner: req.user.id };
  if (mode === 'tickets') filter = { 'registrations.userId': req.user.id };
  const events = await withVenue(Event.find(filter).sort({ startsAt: 1 }));
  res.json({ events: events.map(event => eventView(event, req.user)) });
});

eventsRouter.post('/', organizer, async (req, res) => {
  const body = req.body ?? {};
  const metadata = eventMetadata(body);
  const venueId = objectId(body.venueId, 'venue ID');
  const schedule = makeSlots(body.startsAt, body.endsAt);
  const venue = await Venue.findById(venueId);
  requireCondition(venue, 404, 'Venue not found.', 'NOT_FOUND');
  const capacity = integerField(body.capacity, 'Event capacity', 1, venue.capacity);
  try {
    const event = await Event.create({
      ...metadata, ...schedule, venue: venueId, owner: req.user.id, capacity
    });
    await event.populate('venue');
    res.status(201).json({ event: eventView(event, req.user) });
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, 'The venue is already booked during one or more selected slots.', 'VENUE_CONFLICT');
    throw err;
  }
});

eventsRouter.get('/:id', async (req, res) => {
  const event = await findEvent(objectId(req.params.id, 'event ID'));
  const canView = event.status === 'published' ||
    String(event.owner) === req.user.id ||
    event.registrations.some(r => String(r.userId) === req.user.id);
  requireCondition(canView, 404, 'Event not found.', 'NOT_FOUND');
  res.json({ event: eventView(event, req.user) });
});

eventsRouter.patch('/:id', organizer, async (req, res) => {
  const id = objectId(req.params.id, 'event ID');
  const event = await findEvent(id);
  assertOwner(event, req.user);
  const metadata = eventMetadata(req.body ?? {});
  const updated = await withVenue(Event.findOneAndUpdate({
    _id: id, owner: req.user.id, status: 'published', startsAt: { $gt: new Date() }
  }, { $set: metadata }, { returnDocument: 'after', runValidators: true }));
  requireCondition(updated, 409, 'Only upcoming active events can be edited.', 'EVENT_CLOSED');
  res.json({ event: eventView(updated, req.user) });
});

eventsRouter.post('/:id/cancel', organizer, async (req, res) => {
  const id = objectId(req.params.id, 'event ID');
  const event = await findEvent(id);
  assertOwner(event, req.user);
  const updated = await withVenue(Event.findOneAndUpdate({
    _id: id, owner: req.user.id, status: 'published', startsAt: { $gt: new Date() },
    registrations: { $not: { $elemMatch: { checkedInAt: { $ne: null } } } }
  }, { $set: { status: 'cancelled' } }, { returnDocument: 'after' }));
  requireCondition(updated, 409, 'Cannot cancel a started, cancelled or checked-in event.', 'EVENT_CLOSED');
  res.json({ event: eventView(updated, req.user) });
});

eventsRouter.post('/:id/register', attendee, async (req, res) => {
  const id = objectId(req.params.id, 'event ID');
  const now = new Date();
  const registration = {
    userId: req.user.id, name: req.user.name, email: req.user.email,
    token: randomUUID(), registeredAt: now, checkedInAt: null
  };
  // The filter and push happen atomically on the same event document.
  const updated = await withVenue(Event.findOneAndUpdate({
    _id: id, status: 'published', startsAt: { $gt: now },
    'registrations.userId': { $ne: req.user.id },
    $expr: { $lt: [{ $size: '$registrations' }, '$capacity'] }
  }, { $push: { registrations: registration } }, { returnDocument: 'after', runValidators: true }));
  if (!updated) {
    const event = await findEvent(id);
    if (event.registrations.some(r => String(r.userId) === req.user.id)) throw new HttpError(409, 'You already have a ticket.', 'ALREADY_REGISTERED');
    if (event.status !== 'published' || event.startsAt <= now) throw new HttpError(409, 'Registration has closed.', 'EVENT_CLOSED');
    throw new HttpError(409, 'This event is full.', 'EVENT_FULL');
  }
  res.status(201).json({ event: eventView(updated, req.user) });
});

eventsRouter.delete('/:id/registration', attendee, async (req, res) => {
  const id = objectId(req.params.id, 'event ID');
  const updated = await withVenue(Event.findOneAndUpdate({
    _id: id, status: 'published', startsAt: { $gt: new Date() },
    registrations: { $elemMatch: { userId: req.user.id, checkedInAt: null } }
  }, { $pull: { registrations: { userId: req.user.id } } }, { returnDocument: 'after' }));
  if (!updated) {
    await findEvent(id);
    throw new HttpError(409, 'No cancellable registration found. Checked-in or closed tickets cannot be withdrawn.', 'REGISTRATION_CLOSED');
  }
  res.json({ event: eventView(updated, req.user) });
});

eventsRouter.get('/:id/attendees', organizer, async (req, res) => {
  const event = await findEvent(objectId(req.params.id, 'event ID'));
  assertOwner(event, req.user);
  res.json({ attendees: event.registrations.map(attendeeView) });
});

eventsRouter.post('/:id/check-in', organizer, async (req, res) => {
  const id = objectId(req.params.id, 'event ID');
  const token = ticketCode(req.body?.token);
  const event = await findEvent(id);
  assertOwner(event, req.user);
  const now = new Date();
  const updated = await withVenue(Event.findOneAndUpdate({
    _id: id, owner: req.user.id, status: 'published', endsAt: { $gt: now },
    registrations: { $elemMatch: { token, checkedInAt: null } }
  }, { $set: { 'registrations.$.checkedInAt': now } }, { returnDocument: 'after' }));
  if (!updated) {
    const latest = await findEvent(id);
    if (latest.status !== 'published' || latest.endsAt <= now) throw new HttpError(409, 'This event is closed.', 'EVENT_CLOSED');
    const registration = latest.registrations.find(r => r.token === token);
    if (!registration) throw new HttpError(404, 'Ticket not found for this event.', 'TICKET_NOT_FOUND');
    throw new HttpError(409, 'This ticket has already been checked in.', 'ALREADY_CHECKED_IN');
  }
  const registration = updated.registrations.find(r => r.token === token);
  res.json({ attendee: attendeeView(registration), event: eventView(updated, req.user) });
});
