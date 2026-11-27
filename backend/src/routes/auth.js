import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { HttpError, badRequest } from '../utils/http.js';
import { PASSWORD_HINT, isValidPassword } from '../utils/password.js';
import { findToken, getSettings, logoUrl, sendReset } from '../services/accounts.js';
import { passwordChangedEmail } from '../services/emailTemplates.js';
import { sendEmail } from '../services/messaging.js';

const r = Router();
const USER_COLS = 'id, name, email, role, active, last_login_at, created_at';

// Simple in-memory throttle for login / forgot-password (per instance; enough to slow down guessing).
const hits = new Map();
function throttle(key, max = 10, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const h = (hits.get(key) || []).filter((t) => now - t < windowMs);
  h.push(now);
  hits.set(key, h);
  if (h.length > max) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
}

r.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw badRequest('Email and password are required');
  throttle(`login:${req.ip}:${String(email).toLowerCase()}`);
  const { rows } = await query('SELECT * FROM users WHERE lower(email) = lower($1)', [email.trim()]);
  const user = rows[0];
  if (user && !user.password_set) throw new HttpError(401, 'Please set your password using the link in your invitation email');
  if (!user || !(await bcrypt.compare(password, user.password_hash))) throw new HttpError(401, 'Invalid email or password');
  if (!user.active) throw new HttpError(403, 'This account is disabled. Please contact your admin.');
  await query('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id]);
  const { password_hash, pin, ...safe } = user;
  res.json({ token: signToken(user), user: safe });
});

r.get('/me', requireAuth, async (req, res) => {
  const { rows } = await query(`SELECT ${USER_COLS} FROM users WHERE id = $1`, [req.user.id]);
  if (!rows[0] || !rows[0].active) throw new HttpError(401, 'Account not available');
  res.json(rows[0]);
});

// Update your own name / email (role and status can only be changed by an admin).
r.put('/me', requireAuth, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!name) throw badRequest('Name is required');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw badRequest('Enter a valid email address');
  const { rows: dup } = await query('SELECT 1 FROM users WHERE lower(email) = $1 AND id <> $2', [email, req.user.id]);
  if (dup.length) throw badRequest('Another user already has that email');
  const { rows } = await query(`UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING ${USER_COLS}`, [name, email, req.user.id]);
  res.json(rows[0]);
});

async function notifyPasswordChanged(req, userId) {
  const [{ rows: [u] }, settings] = await Promise.all([query('SELECT id, name, email FROM users WHERE id = $1', [userId]), getSettings()]);
  let when = new Date().toISOString();
  try { when = new Intl.DateTimeFormat(settings.locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: settings.timezone }).format(new Date()); } catch { /* keep ISO */ }
  const mail = passwordChangedEmail(settings, { name: u.name, when, logoUrl: logoUrl(req, settings) });
  await sendEmail({ to: u.email, ...mail, kind: 'password_changed', userId: u.id, fromName: settings.company_name });
}

r.put('/password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!isValidPassword(newPassword)) throw badRequest(PASSWORD_HINT);
  if (newPassword === currentPassword) throw badRequest('Choose a password you have not used before');
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!rows[0] || !(await bcrypt.compare(currentPassword || '', rows[0].password_hash))) throw badRequest('Current password is incorrect');
  await query('UPDATE users SET password_hash = $1, password_set = true WHERE id = $2', [await bcrypt.hash(newPassword, 10), req.user.id]);
  notifyPasswordChanged(req, req.user.id).catch(() => {});
  res.json({ ok: true });
});

// ---- Forgot / reset password (public) -------------------------------------------------

// Always answers the same way so nobody can find out which emails have accounts.
r.post('/forgot', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw badRequest('Enter a valid email address');
  throttle(`forgot:${req.ip}`, 5);
  const { rows } = await query('SELECT id, name, email, active FROM users WHERE lower(email) = $1', [email]);
  if (rows[0]?.active) await sendReset(req, rows[0]);
  res.json({ ok: true, message: 'If that email belongs to an account, a reset link is on its way.' });
});

// Check a link before showing the form.
r.get('/reset/:token', async (req, res) => {
  const t = await findToken(req.params.token);
  if (!t) throw badRequest('This link has expired or was already used. Ask for a new one.');
  res.json({ name: t.name, email: t.email, purpose: t.purpose });
});

r.post('/reset', async (req, res) => {
  const { token, password } = req.body || {};
  const t = await findToken(token);
  if (!t) throw badRequest('This link has expired or was already used. Ask for a new one.');
  if (!isValidPassword(password)) throw badRequest(PASSWORD_HINT);
  await query('UPDATE users SET password_hash = $1, password_set = true WHERE id = $2', [await bcrypt.hash(password, 10), t.user_id]);
  await query('UPDATE password_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [t.user_id]);
  if (t.purpose === 'reset') notifyPasswordChanged(req, t.user_id).catch(() => {});
  res.json({ ok: true, email: t.email });
});

export default r;
