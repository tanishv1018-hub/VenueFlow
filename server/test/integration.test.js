import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Venue } from '../src/models/Venue.js';
import { Event } from '../src/models/Event.js';

let mongo, api, organizer, otherOrganizer, attendeeA, attendeeB, venue;
const auth = account => ({ Authorization: 'Bearer ' + account.token });
const future = Math.ceil((Date.now() + 2 * 60 * 60 * 1000) / 1800000) * 1800000;
const iso = n => new Date(future + n * 1800000).toISOString();
const signup = async (name, role) => {
  const response = await api.post('/api/auth/register').send({ name, role, email: name.toLowerCase()+'@test.local', password:'secure-test-password' });
  assert.equal(response.status,201,JSON.stringify(response.body));
  return response.body;
};
const createEvent = (account, overrides={}) => api.post('/api/events').set(auth(account)).send({
  name:'Engineering workshop', description:'A live demo', category:'Workshop',
  venueId:venue.id, startsAt:iso(0), endsAt:iso(2), capacity:1, ...overrides
});
before(async () => {
  // Optional external URI must point to a dedicated disposable test database.
  const uri = process.env.TEST_MONGODB_URI;
  if (!uri) mongo = await MongoMemoryServer.create({ binary: { version: process.env.MONGOMS_VERSION || "7.0.24" } });
  await mongoose.connect(uri || mongo.getUri(), { dbName:'venueflow_test_'+Date.now() });
  await Promise.all([User.createIndexes(),Venue.createIndexes(),Event.createIndexes()]);
  api = request(createApp({jwtSecret:'a-test-only-jwt-secret-at-least-32-characters',authRateLimit:false}));
  organizer=await signup('Organizer','organizer');
  otherOrganizer=await signup('Other','organizer');
  attendeeA=await signup('AttendeeA','attendee');
  attendeeB=await signup('AttendeeB','attendee');
  const response=await api.post('/api/venues').set(auth(organizer)).send({name:'Seminar Hall',location:'Main Building',capacity:20});
  assert.equal(response.status,201);
  venue=response.body.venue;
});
after(async () => {
  if (mongoose.connection.readyState===1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if(mongo) await mongo.stop();
});

test('authentication, validation and role access', async () => {
  assert.equal((await api.get('/api/health')).status,200);
  assert.equal((await api.get('/api/events')).status,401);
  assert.equal((await api.post('/api/auth/register').send({name:'Organizer',role:'organizer',email:'organizer@test.local',password:'secure-test-password'})).status,409);
  assert.equal((await api.post('/api/auth/login').send({email:'organizer@test.local',password:'wrong'})).status,401);
  const loggedIn=await api.post('/api/auth/login').send({email:'organizer@test.local',password:'secure-test-password'});
  assert.equal(loggedIn.status,200);
  assert.ok(!loggedIn.body.user.passwordHash);
  assert.equal((await api.get('/api/auth/me').set(auth(loggedIn.body))).body.user.role,'organizer');
  assert.equal((await api.post('/api/venues').set(auth(attendeeA)).send({name:'No',location:'No',capacity:1})).status,403);
  assert.equal((await createEvent(attendeeA)).status,403);
  assert.equal((await createEvent(organizer,{capacity:21})).status,400);
  assert.equal((await api.get('/api/events/bad-id').set(auth(organizer))).status,400);
  assert.equal((await api.post('/api/venues').set(auth(organizer)).set('Content-Type','application/json').send('{"oops":')).status,400);
});

test('concurrent overlapping venue reservations accept exactly one; adjacent slot succeeds', async () => {
  const results=await Promise.all([createEvent(organizer),createEvent(otherOrganizer,{name:'Conflicting workshop'})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409],JSON.stringify(results.map(r=>r.body)));
  const conflict=results.find(r=>r.status===409);
  assert.equal(conflict.body.error.code,'VENUE_CONFLICT');
  const event=results.find(r=>r.status===201).body.event;
  const owner=event.isOwner && results[0].status===201?organizer:otherOrganizer;
  const forbidden=owner===organizer?otherOrganizer:organizer;
  assert.equal((await api.get('/api/events/'+event.id+'/attendees').set(auth(forbidden))).status,403);
  assert.equal((await api.post('/api/events/'+event.id+'/cancel').set(auth(owner))).status,200);
  const rebook=await createEvent(organizer);
  assert.equal(rebook.status,201,'cancel releases the venue slots');
  assert.equal((await createEvent(organizer,{startsAt:iso(2),endsAt:iso(3)})).status,201);
  const schedule=await api.get('/api/venues/'+venue.id+'/schedule').set(auth(organizer));
  assert.equal(schedule.body.schedule.length,2);
});

test('concurrent last-seat registrations, duplicate prevention and private ticket data', async () => {
  const created=await createEvent(organizer,{name:'One-seat meetup',startsAt:iso(4),endsAt:iso(6)});
  assert.equal(created.status,201);
  const id=created.body.event.id;
  const results=await Promise.all([attendeeA,attendeeB].map(a=>api.post('/api/events/'+id+'/register').set(auth(a))));
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
  assert.equal(results.find(r=>r.status===409).body.error.code,'EVENT_FULL');
  const winner=results[0].status===201?attendeeA:attendeeB;
  const loser=winner===attendeeA?attendeeB:attendeeA;
  const token=results.find(r=>r.status===201).body.event.myRegistration.token;
  const duplicate=await api.post('/api/events/'+id+'/register').set(auth(winner));
  assert.equal(duplicate.body.error.code,'ALREADY_REGISTERED');
  const otherView=await api.get('/api/events/'+id).set(auth(loser));
  assert.equal(otherView.body.event.myRegistration,null);
  assert.ok(!JSON.stringify(otherView.body).includes(token));
  const organizerView=await api.get('/api/events/'+id+'/attendees').set(auth(organizer));
  assert.equal(organizerView.body.attendees.length,1);
  assert.ok(!JSON.stringify(organizerView.body).includes(token));
  const withdrawn=await api.delete('/api/events/'+id+'/registration').set(auth(winner));
  assert.equal(withdrawn.status,200);
  assert.equal(withdrawn.body.event.myRegistration,null);
  const accepted=await api.post('/api/events/'+id+'/register').set(auth(loser));
  assert.equal(accepted.status,201);
  assert.notEqual(accepted.body.event.myRegistration.token,token);
});

test('ticket check-in is event-specific, single-use and permission protected', async () => {
  const created=await createEvent(organizer,{name:'QR demo',startsAt:iso(7),endsAt:iso(9),capacity:2});
  const id=created.body.event.id;
  const registered=await api.post('/api/events/'+id+'/register').set(auth(attendeeA));
  assert.equal(registered.status,201);
  const token=registered.body.event.myRegistration.token;
  const another=await createEvent(organizer,{name:'Other event',startsAt:iso(10),endsAt:iso(11)});
  assert.equal((await api.post('/api/events/'+another.body.event.id+'/check-in').set(auth(organizer)).send({token})).status,404);
  assert.equal((await api.post('/api/events/'+id+'/check-in').set(auth(otherOrganizer)).send({token})).status,403);
  assert.equal((await api.post('/api/events/'+id+'/check-in').set(auth(attendeeA)).send({token})).status,403);
  const scans=await Promise.all([1,2].map(()=>api.post('/api/events/'+id+'/check-in').set(auth(organizer)).send({token})));
  assert.deepEqual(scans.map(r=>r.status).sort(),[200,409]);
  assert.equal(scans.find(r=>r.status===409).body.error.code,'ALREADY_CHECKED_IN');
  assert.equal(scans.find(r=>r.status===200).body.event.checkedInCount,1);
  assert.equal((await api.delete('/api/events/'+id+'/registration').set(auth(attendeeA))).status,409);
  assert.equal((await api.post('/api/events/'+id+'/cancel').set(auth(organizer))).status,409);
  const tickets=await api.get('/api/events?mode=tickets').set(auth(attendeeA));
  assert.ok(tickets.body.events.find(e=>e.id===id).myRegistration.checkedInAt);
});

test('metadata update and cancelled-event visibility', async () => {
  const created=await createEvent(organizer,{name:'Editable event',startsAt:iso(12),endsAt:iso(13)});
  const id=created.body.event.id;
  const edited=await api.patch('/api/events/'+id).set(auth(organizer)).send({name:'Updated name',description:'Updated details',category:'Seminar'});
  assert.equal(edited.status,200);
  assert.equal(edited.body.event.name,'Updated name');
  assert.equal((await api.patch('/api/events/'+id).set(auth(otherOrganizer)).send({name:'Stolen',category:'Meetup'})).status,403);
  const cancelled=await api.post('/api/events/'+id+'/cancel').set(auth(organizer));
  assert.equal(cancelled.status,200);
  assert.equal(cancelled.body.event.status,'cancelled');
  assert.equal((await api.get('/api/events/'+id).set(auth(attendeeB))).status,404);
  assert.equal((await api.post('/api/events/'+id+'/register').set(auth(attendeeA))).status,409);
});
