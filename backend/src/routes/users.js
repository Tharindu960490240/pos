import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { query } from '../db.js';
import { ROLE_RANK } from '../middleware/auth.js';
import { badRequest, buildUpdate, forbidden, notFound, pick } from '../utils/http.js';
import { PASSWORD_HINT, isValidPassword } from '../utils/password.js';
import { sendInvite, sendReset } from '../services/accounts.js';

const r = Router();
const COLS = 'id, name, email, role, active, password_set, last_login_at, created_at';

r.get('/', async (_req, res) => {
  const { rows } = await query(
    `SELECT ${COLS.split(', ').map((c) => 'u.' + c).join(', ')},
            COUNT(s.id)::int AS sales_count, COALESCE(SUM(s.total) FILTER (WHERE s.status='completed'),0) AS sales_total
       FROM users u LEFT JOIN sales s ON s.user_id = u.id
      GROUP BY u.id ORDER BY u.role = 'super_admin' DESC, u.name`);
  res.json(rows);
});

// You can only create / edit users with a lower role than your own (the owner can do anything).
function assertCanManage(actor, targetRole) {
  if (actor.role === 'super_admin') return;
  if ((ROLE_RANK[targetRole] || 0) >= ROLE_RANK[actor.role]) throw forbidden('You can only manage users below your own role');
}

/**
 * POST /users { name, email, role, password?, sendInvite? }
 *  - with a password: the account works straight away (optionally also emails a welcome/invite link)
 *  - without a password: an invite email lets the person choose their own
 */
r.post('/', async (req, res) => {
  const { name, email, password, role = 'cashier' } = req.body || {};
  const invite = req.body?.sendInvite ?? !password;
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '')) throw badRequest('Name and a valid email are required');
  if (password && !isValidPassword(password)) throw badRequest(PASSWORD_HINT);
  if (!password && !invite) throw badRequest('Set a password or send an invitation email');
  if (!ROLE_RANK[role]) throw badRequest('Invalid role');
  assertCanManage(req.user, role);
  const { rows: dup } = await query('SELECT 1 FROM users WHERE lower(email) = lower($1)', [email.trim()]);
  if (dup.length) throw badRequest('A user with that email already exists');

  const hash = await bcrypt.hash(password || crypto.randomBytes(24).toString('hex'), 10);
  const { rows: [user] } = await query(
    `INSERT INTO users (name, email, password_hash, role, password_set) VALUES ($1,$2,$3,$4,$5) RETURNING ${COLS}`,
    [name.trim(), email.trim().toLowerCase(), hash, role, !!password]);
  const message = invite ? await sendInvite(req, user, req.user.name) : null;
  res.status(201).json({ ...user, sales_count: 0, sales_total: 0, message });
});

r.put('/:id', async (req, res) => {
  const { rows: [target] } = await query('SELECT * FROM users WHERE id = $1', [req.params.id]);
  if (!target) throw notFound('User not found');
  assertCanManage(req.user, target.role);
  const f = pick(req.body, ['name', 'email', 'role', 'active']);
  if (f.role) { if (!ROLE_RANK[f.role]) throw badRequest('Invalid role'); assertCanManage(req.user, f.role); }
  if (String(target.id) === String(req.user.id) && (f.active === false || (f.role && f.role !== target.role))) {
    throw badRequest('You cannot disable yourself or change your own role');
  }
  if (req.body?.password) {
    if (!isValidPassword(req.body.password)) throw badRequest(PASSWORD_HINT);
    f.password_hash = await bcrypt.hash(req.body.password, 10);
    f.password_set = true;
  }
  if (!Object.keys(f).length) throw badRequest('Nothing to update');
  const { sql, values, next } = buildUpdate(f);
  const { rows } = await query(`UPDATE users SET ${sql} WHERE id = $${next} RETURNING ${COLS}`, [...values, req.params.id]);
  res.json(rows[0]);
});

// Email a password reset link (or a fresh invite if they never set a password).
r.post('/:id/send-reset', async (req, res) => {
  const { rows: [target] } = await query(`SELECT ${COLS} FROM users WHERE id = $1`, [req.params.id]);
  if (!target) throw notFound('User not found');
  assertCanManage(req.user, target.role);
  if (!target.active) throw badRequest('Re-activate this user first');
  const message = target.password_set ? await sendReset(req, target, req.user.name) : await sendInvite(req, target, req.user.name);
  res.json({ ok: true, kind: target.password_set ? 'reset' : 'invite', message });
});

r.delete('/:id', async (req, res) => {
  const { rows: [target] } = await query('SELECT * FROM users WHERE id = $1', [req.params.id]);
  if (!target) throw notFound('User not found');
  if (String(target.id) === String(req.user.id)) throw badRequest('You cannot delete yourself');
  assertCanManage(req.user, target.role);
  if (target.role === 'super_admin') {
    const { rows: [{ count }] } = await query(`SELECT COUNT(*) FROM users WHERE role = 'super_admin' AND active`);
    if (count <= 1) throw badRequest('At least one owner (super admin) must remain');
  }
  // Keep sales history: users with sales are disabled rather than deleted.
  const { rows: [{ count }] } = await query('SELECT COUNT(*) FROM sales WHERE user_id = $1', [target.id]);
  if (count > 0) {
    await query('UPDATE users SET active = false WHERE id = $1', [target.id]);
    return res.json({ ok: true, disabled: true });
  }
  await query('DELETE FROM users WHERE id = $1', [target.id]);
  res.json({ ok: true, disabled: false });
});

export default r;
