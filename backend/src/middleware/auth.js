import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/http.js';

const SECRET = process.env.JWT_SECRET || 'dev-only-change-me';
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn('[auth] JWT_SECRET is not set! Set it in your Vercel project environment variables.');
}

export const ROLE_RANK = { cashier: 1, manager: 2, admin: 3, super_admin: 4 };

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, name: user.name }, SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '12h',
  });
}

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, 'Authentication required'));
  try {
    const payload = jwt.verify(token, SECRET);
    req.user = { id: payload.sub, role: payload.role, name: payload.name };
    next();
  } catch {
    next(new HttpError(401, 'Session expired, please sign in again'));
  }
}

/** Allow a role and everything above it, e.g. requireRole('manager'). */
export const requireRole = (minRole) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Authentication required'));
  if ((ROLE_RANK[req.user.role] || 0) < ROLE_RANK[minRole]) {
    return next(new HttpError(403, 'You do not have permission to do that'));
  }
  next();
};
