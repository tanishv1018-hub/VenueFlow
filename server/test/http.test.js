import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp({ jwtSecret: 'test-secret-longer-than-thirty-two-characters', authRateLimit: false });
test('API rejects anonymous requests before accessing the database', async () => {
  const response = await request(app).get('/api/events');
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'UNAUTHORIZED');
});
test('malformed JSON receives a consistent API error', async () => {
  const response = await request(app).post('/api/auth/register').set('Content-Type','application/json').send('{bad');
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_JSON');
});
test('invalid account data receives validation error before database access', async () => {
  const response = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: 'short', role: 'admin' });
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code,'VALIDATION_ERROR');
});
test('unknown route and database health return appropriate status', async () => {
  const response = await request(app).get('/api/unknown');
  assert.equal(response.status,404);
  assert.equal((await request(app).get('/api/health')).status,503);
});
test('failed token signature is rejected without database access', async () => {
  const response = await request(app).get('/api/auth/me').set('Authorization','Bearer malformed-token');
  assert.equal(response.status,401);
  assert.equal(response.body.error.code,'UNAUTHORIZED');
});
