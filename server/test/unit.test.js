import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSlots, integerField, normalizeEmail, objectId, eventMetadata, ticketCode, validatePassword } from '../src/services/validation.js';
import { hashPassword, verifyPassword } from '../src/services/passwords.js';
import { eventView } from '../src/services/serializers.js';

const now = Date.parse('2030-01-01T09:00:00Z');

test('slot intervals are half-open and adjacent bookings share no reserved slot', () => {
  const a = makeSlots('2030-01-01T10:00:00Z', '2030-01-01T11:00:00Z', now);
  const b = makeSlots('2030-01-01T11:00:00Z', '2030-01-01T12:00:00Z', now);
  assert.equal(a.reservationSlots.length, 2);
  assert.equal(b.reservationSlots.length, 2);
  assert.equal(a.reservationSlots.at(-1).toISOString(), '2030-01-01T10:30:00.000Z');
  assert.ok(!a.reservationSlots.some(x => b.reservationSlots.some(y => +x === +y)));
});
test('rejects nonaligned, past, backwards, overlong and timezone-free schedules', () => {
  for (const [a,b] of [
    ['2030-01-01T10:15:00Z','2030-01-01T11:00:00Z'],
    ['2030-01-01T08:30:00Z','2030-01-01T10:00:00Z'],
    ['2030-01-01T10:00:00Z','2030-01-01T09:30:00Z'],
    ['2030-01-01T10:00:00Z','2030-01-02T00:00:00Z'],
    ['2030-01-01T10:00:00','2030-01-01T11:00:00'],
    ['nonsenseZ','2030-01-01T11:00:00Z']
  ]) assert.throws(() => makeSlots(a,b,now), { code: 'INVALID_SCHEDULE' });
});
test('accepts ISO timestamp with numeric time zone', () => {
  assert.equal(makeSlots('2030-01-01T15:30:00+05:30', '2030-01-01T16:00:00+05:30', now).startsAt.toISOString(), '2030-01-01T10:00:00.000Z');
});
test('validates capacities rather than coercing numeric strings', () => {
  assert.equal(integerField(10,'Capacity',1,20), 10);
  for (const n of [0,21,2.5,'10',null]) assert.throws(() => integerField(n,'Capacity',1,20), { code:'VALIDATION_ERROR' });
});
test('validates email, object id, ticket code and password', () => {
  assert.equal(normalizeEmail(' X@Example.Com '),'x@example.com');
  assert.throws(() => normalizeEmail('oops'));
  assert.throws(() => objectId('bad'));
  assert.throws(() => ticketCode('bad'));
  assert.throws(() => validatePassword('short'));
  assert.equal(ticketCode('2F0BF210-4DCF-48B3-A98F-563ACC13D120'),'2f0bf210-4dcf-48b3-a98f-563acc13d120');
});
test('event metadata trims strings and rejects unknown categories', () => {
  assert.deepEqual(eventMetadata({name:' Test event ',category:'Meetup'}), {name:'Test event',description:'',category:'Meetup'});
  assert.throws(() => eventMetadata({name:'Test',category:'unknown'}));
});
test('passwords use distinct salted hashes and verify correctly', async () => {
  const first=await hashPassword('correct horse battery staple');
  const second=await hashPassword('correct horse battery staple');
  assert.notEqual(first,second);
  assert.equal(await verifyPassword('correct horse battery staple',first),true);
  assert.equal(await verifyPassword('wrong',first),false);
});
test('event serialization never exposes other attendee tokens or email', () => {
  const raw = {_id:'event',owner:'owner',venue:{_id:'venue',name:'Hall'},registrations:[
    {userId:'user1',token:'private-one',email:'one@test.com',registeredAt:new Date()},
    {userId:'user2',token:'private-two',email:'two@test.com',checkedInAt:new Date()}
  ]};
  const serialized=eventView(raw,{id:'user1'});
  assert.equal(serialized.registeredCount,2);
  assert.equal(serialized.checkedInCount,1);
  assert.equal(serialized.myRegistration.token,'private-one');
  assert.ok(!JSON.stringify(serialized).includes('private-two'));
  assert.ok(!JSON.stringify(serialized).includes('two@test.com'));
  assert.equal(eventView(raw,{id:'owner'}).myRegistration,null);
});
