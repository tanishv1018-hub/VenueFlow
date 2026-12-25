import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { publicUser } from '../services/serializers.js';
import { HttpError } from '../services/errors.js';

export function createAuth(secret) {
  const issueToken = user => jwt.sign({ sub: String(user._id) }, secret, {
    algorithm: 'HS256', expiresIn: '8h', issuer: 'venueflow'
  });

  async function authenticate(req, res, next) {
    const header = req.get('authorization') || '';
    if (!header.startsWith('Bearer ')) throw new HttpError(401, 'Please sign in.', 'UNAUTHORIZED');
    let payload;
    try {
      payload = jwt.verify(header.slice(7), secret, { algorithms: ['HS256'], issuer: 'venueflow' });
    } catch {
      throw new HttpError(401, 'Session expired or invalid. Please sign in.', 'UNAUTHORIZED');
    }
    const user = await User.findById(payload.sub);
    if (!user) throw new HttpError(401, 'Account not found.', 'UNAUTHORIZED');
    req.user = publicUser(user);
    next();
  }

  return { issueToken, authenticate };
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) throw new HttpError(403, 'You do not have permission to perform this action.', 'FORBIDDEN');
    next();
  };
}
