/**
 * Create (or reset) the owner / super admin account for a real shop – no demo data needed.
 *
 *   OWNER_NAME="Tharindu Silva" OWNER_EMAIL=owner@myshop.com OWNER_PASSWORD='Strong@Pass1' npm run create-owner
 */
import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';
import { isValidPassword, PASSWORD_HINT } from '../src/utils/password.js';

const name = (process.env.OWNER_NAME || 'Owner').trim();
const email = (process.env.OWNER_EMAIL || '').trim().toLowerCase();
const password = process.env.OWNER_PASSWORD || '';

if (!/^\S+@\S+\.\S+$/.test(email)) { console.error('Set OWNER_EMAIL to a valid email'); process.exit(1); }
if (!isValidPassword(password)) { console.error(PASSWORD_HINT); process.exit(1); }

try {
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, active, password_set) VALUES ($1,$2,$3,'super_admin',true,true)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash, role = 'super_admin', active = true, password_set = true
     RETURNING id`, [name, email, hash]);
  console.log(`OK  Owner account ready (id ${rows[0].id}): ${email}`);
} catch (e) {
  console.error('ERROR ', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
