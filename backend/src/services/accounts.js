import crypto from 'node:crypto';
import { query } from '../db.js';
import { inviteEmail, resetEmail } from './emailTemplates.js';
import { sendEmail } from './messaging.js';

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export const RESET_MINUTES = 60;
export const INVITE_HOURS = 72;

/** Frontend URL for links in emails: APP_URL, else the Origin of the browser request. */
export function appUrl(req) {
  const fromEnv = process.env.APP_URL;
  const origin = req.headers.origin;
  const firstCors = (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).find((s) => s && s !== '*');
  return (fromEnv || origin || firstCors || 'http://localhost:5173').replace(/\/$/, '');
}

/** Public URL of this API (for the logo image in emails). */
export function apiUrl(req) {
  if (process.env.API_URL) return process.env.API_URL.replace(/\/$/, '');
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0];
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
}

/** Email apps block data: and most SVG images, so only link raster logos; otherwise the template shows initials. */
export function logoUrl(req, settings) {
  if (!settings.logo || settings.logo.startsWith('data:image/svg')) return null;
  return `${apiUrl(req)}/api/settings/logo?v=${new Date(settings.updated_at).getTime()}`;
}

export async function getSettings() {
  const { rows } = await query('SELECT * FROM settings WHERE id = 1');
  return rows[0];
}

/** Create a single-use token. Older unused tokens of the same purpose are cancelled. */
export async function createToken(userId, purpose) {
  const token = crypto.randomBytes(32).toString('base64url');
  const minutes = purpose === 'invite' ? INVITE_HOURS * 60 : RESET_MINUTES;
  await query(`UPDATE password_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL`, [userId]);
  await query(
    `INSERT INTO password_tokens (user_id, token_hash, purpose, expires_at) VALUES ($1,$2,$3, now() + ($4 || ' minutes')::interval)`,
    [userId, sha256(token), purpose, minutes]);
  return token;
}

/** Look up a valid (unused, unexpired) token. */
export async function findToken(token) {
  if (!token) return null;
  const { rows } = await query(
    `SELECT t.*, u.name, u.email, u.active FROM password_tokens t JOIN users u ON u.id = t.user_id
      WHERE t.token_hash = $1 AND t.used_at IS NULL AND t.expires_at > now()`, [sha256(token)]);
  return rows[0] && rows[0].active ? rows[0] : null;
}

export async function sendInvite(req, user, invitedBy) {
  const [settings, token] = await Promise.all([getSettings(), createToken(user.id, 'invite')]);
  const link = `${appUrl(req)}/reset-password?token=${token}&welcome=1`;
  const mail = inviteEmail(settings, { name: user.name, email: user.email, role: user.role, link, invitedBy, expiresHours: INVITE_HOURS, logoUrl: logoUrl(req, settings) });
  return sendEmail({ to: user.email, ...mail, kind: 'invite', userId: user.id, fromName: settings.company_name, replyTo: settings.email || undefined });
}

export async function sendReset(req, user, requestedByAdmin) {
  const [settings, token] = await Promise.all([getSettings(), createToken(user.id, 'reset')]);
  const link = `${appUrl(req)}/reset-password?token=${token}`;
  const mail = resetEmail(settings, { name: user.name, link, expiresMinutes: RESET_MINUTES, requestedByAdmin, logoUrl: logoUrl(req, settings) });
  return sendEmail({ to: user.email, ...mail, kind: 'reset', userId: user.id, fromName: settings.company_name, replyTo: settings.email || undefined });
}
