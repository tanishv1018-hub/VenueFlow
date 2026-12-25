import { requireCondition } from './errors.js';

export const SLOT_MS = 30 * 60 * 1000;
export const MAX_CAPACITY = 500;
export const CATEGORIES = ['Workshop', 'Conference', 'Meetup', 'Seminar', 'Club event', 'Other'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function stringField(value, label, min, max) {
  requireCondition(typeof value === 'string', 400, label + ' is required.', 'VALIDATION_ERROR');
  const trimmed = value.trim();
  requireCondition(trimmed.length >= min && trimmed.length <= max, 400,
    label + ' must contain ' + min + '–' + max + ' characters.', 'VALIDATION_ERROR');
  return trimmed;
}

export function integerField(value, label, min, max) {
  requireCondition(Number.isInteger(value) && value >= min && value <= max, 400,
    label + ' must be a whole number between ' + min + ' and ' + max + '.', 'VALIDATION_ERROR');
  return value;
}

export function normalizeEmail(value) {
  const email = stringField(value, 'Email', 3, 254).toLowerCase();
  requireCondition(emailPattern.test(email), 400, 'Enter a valid email address.', 'VALIDATION_ERROR');
  return email;
}

export function validatePassword(value) {
  requireCondition(typeof value === 'string' && value.length >= 8 && value.length <= 128, 400,
    'Password must be 8–128 characters.', 'VALIDATION_ERROR');
  return value;
}

export function objectId(value, label = 'ID') {
  requireCondition(typeof value === 'string' && /^[a-f\d]{24}$/i.test(value), 400,
    'Invalid ' + label + '.', 'VALIDATION_ERROR');
  return value;
}

export function makeSlots(startValue, endValue, now = Date.now()) {
  requireCondition(typeof startValue === 'string' && typeof endValue === 'string' &&
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(startValue) && /(?:Z|[+-]\d{2}:\d{2})$/i.test(endValue),
    400, 'Dates must include a time zone.', 'INVALID_SCHEDULE');
  const start = new Date(startValue);
  const end = new Date(endValue);
  const a = start.getTime(), b = end.getTime();
  requireCondition(Number.isFinite(a) && Number.isFinite(b) && a > now && b > a, 400,
    'Choose a future start and an end after the start.', 'INVALID_SCHEDULE');
  requireCondition(a % SLOT_MS === 0 && b % SLOT_MS === 0, 400,
    'Start and end must be aligned to 30-minute time slots.', 'INVALID_SCHEDULE');
  requireCondition(b - a <= 12 * 60 * 60 * 1000, 400,
    'Events can last up to 12 hours.', 'INVALID_SCHEDULE');
  const slots = [];
  for (let t = a; t < b; t += SLOT_MS) slots.push(new Date(t));
  return { startsAt: start, endsAt: end, reservationSlots: slots };
}

export function eventMetadata(body) {
  const name = stringField(body.name, 'Event name', 3, 100);
  const description = stringField(body.description ?? '', 'Description', 0, 1500);
  requireCondition(CATEGORIES.includes(body.category), 400, 'Choose an event category.', 'VALIDATION_ERROR');
  return { name, description, category: body.category };
}

export function ticketCode(value) {
  const normalized = stringField(value, 'Ticket code', 36, 36).toLowerCase();
  requireCondition(/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/.test(normalized),
    400, 'Invalid ticket code.', 'VALIDATION_ERROR');
  return normalized;
}
