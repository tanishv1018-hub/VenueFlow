import { Router } from 'express';
import { User } from '../models/User.js';
import { publicUser } from '../services/serializers.js';
import { hashPassword, verifyPassword } from '../services/passwords.js';
import { normalizeEmail, stringField, validatePassword } from '../services/validation.js';
import { requireCondition, HttpError } from '../services/errors.js';

export function authRoutes({ issueToken, authenticate }) {
  const router = Router();
  router.post('/register', async (req, res) => {
    const body = req.body ?? {};
    const name = stringField(body.name, 'Name', 2, 80);
    const email = normalizeEmail(body.email);
    const password = validatePassword(body.password);
    requireCondition(['organizer', 'attendee'].includes(body.role), 400, 'Choose a valid account type.', 'VALIDATION_ERROR');
    try {
      const user = await User.create({ name, email, passwordHash: await hashPassword(password), role: body.role });
      res.status(201).json({ token: issueToken(user), user: publicUser(user) });
    } catch (err) {
      if (err.code === 11000) throw new HttpError(409, 'An account already exists with that email.', 'EMAIL_EXISTS');
      throw err;
    }
  });

  router.post('/login', async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;
    requireCondition(typeof password === 'string' && password.length > 0 && password.length <= 128, 400,
      'Enter your password.', 'VALIDATION_ERROR');
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new HttpError(401, 'Incorrect email or password.', 'INVALID_CREDENTIALS');
    }
    res.json({ token: issueToken(user), user: publicUser(user) });
  });

  router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));
  return router;
}
