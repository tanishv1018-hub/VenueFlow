// Local-only convenience runner: starts a genuine MongoDB process and serves
// the built React app and API on the same origin. No Atlas account is required.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from './app.js';
import { User } from './models/User.js';
import { Venue } from './models/Venue.js';
import { Event } from './models/Event.js';

const dataPath = fileURLToPath(new URL('../../.venueflow-data/', import.meta.url));
const dbPath = path.join(dataPath, 'db');
let database, httpServer, closing = false;
async function close() {
  if (closing) return;
  closing = true;
  if (httpServer) await new Promise(resolve => httpServer.close(resolve));
  await mongoose.disconnect();
  if (database) await database.stop({ doCleanup: false });
}
async function main() {
  await fs.mkdir(dbPath, { recursive: true });
  let secret;
  const secretPath = path.join(dataPath, 'jwt-secret');
  try { secret = await fs.readFile(secretPath, 'utf8'); }
  catch (err) {
    if (err.code !== 'ENOENT') throw err;
    secret = randomBytes(48).toString('hex');
    await fs.writeFile(secretPath, secret, { mode: 0o600, flag: 'wx' });
  }
  database = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || "7.0.24" },
    instance: { dbPath, storageEngine: 'wiredTiger', ip: '127.0.0.1' }
  });
  await mongoose.connect(database.getUri(), { dbName: 'venueflow' });
  await Promise.all([User.createIndexes(), Venue.createIndexes(), Event.createIndexes()]);
  const app = createApp({ jwtSecret: secret, staticFiles: true });
  httpServer = app.listen(4000, '127.0.0.1', () => {
    console.log('VenueFlow is ready at http://localhost:4000');
    console.log('Local data is saved in .venueflow-data. Press Ctrl+C to stop safely.');
  });
  httpServer.on('error', async err => { console.error(err.message); await close(); process.exitCode = 1; });
}
process.once('SIGINT', () => close().catch(console.error));
process.once('SIGTERM', () => close().catch(console.error));
main().catch(async err => { console.error('Demo startup failed:', err.message); await close(); process.exitCode=1; });
