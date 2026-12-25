import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { createAuth } from './middleware/auth.js';
import { authRoutes } from './routes/auth.js';
import { venuesRouter } from './routes/venues.js';
import { eventsRouter } from './routes/events.js';
import { HttpError } from './services/errors.js';

const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
export function createApp({ jwtSecret, staticFiles = false, authRateLimit = true } = {}) {
  if (typeof jwtSecret !== 'string' || jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters.');
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: staticFiles ? {
    directives: { 'img-src': ["'self'", 'data:', 'blob:'], 'style-src': ["'self'", "'unsafe-inline'"], 'upgrade-insecure-requests': null }
  } : false }));
  app.use(express.json({ limit: '32kb' }));
  const auth = createAuth(jwtSecret);

  app.get('/api/health', (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'database unavailable' });
  });
  if (authRateLimit) {
    app.use('/api/auth', rateLimit({
      windowMs: 10 * 60 * 1000, limit: 40,
      standardHeaders: 'draft-7', legacyHeaders: false,
      skip: req => req.method === 'GET',
      message: { error: { code: 'RATE_LIMIT', message: 'Too many attempts. Try again in a few minutes.' } }
    }));
  }
  app.use('/api/auth', authRoutes(auth));
  app.use('/api/venues', auth.authenticate, venuesRouter);
  app.use('/api/events', auth.authenticate, eventsRouter);
  app.use('/api', (req, res) => { throw new HttpError(404, 'API route not found.', 'NOT_FOUND'); });

  if (staticFiles && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON request.' } });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: { code: 'BODY_TOO_LARGE', message: 'Request is too large.' } });
    if (err instanceof HttpError) return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid request data.' } });
    }
    if (err.code === 11000) return res.status(409).json({ error: { code: 'DUPLICATE', message: 'A conflicting record already exists.' } });
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred. Please try again.' } });
  });
  return app;
}
