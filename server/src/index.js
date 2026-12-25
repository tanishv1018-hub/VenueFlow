import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { Event } from './models/Event.js';
import { User } from './models/User.js';
import { Venue } from './models/Venue.js';

async function main() {
  const { MONGODB_URI, JWT_SECRET, PORT = '4000', NODE_ENV } = process.env;
  if (!MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env before starting.');
  const app = createApp({ jwtSecret: JWT_SECRET, staticFiles: NODE_ENV === 'production' });
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  // Wait for indexes before accepting writes, especially the unique booking index.
  await Promise.all([Event.createIndexes(), User.createIndexes(), Venue.createIndexes()]);
  const server = app.listen(Number(PORT), '0.0.0.0', () => console.log('VenueFlow API listening on port ' + PORT));
  async function shutdown() {
    server.close(async () => { await mongoose.disconnect(); process.exit(0); });
  }
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
main().catch(err => { console.error(err.message); process.exit(1); });
