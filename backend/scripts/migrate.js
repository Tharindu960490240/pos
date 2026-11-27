import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { pool } from '../src/db.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const sql = await readFile(path.join(dir, '../db/schema.sql'), 'utf8');

try {
  await pool.query(sql);
  console.log('OK  Schema is up to date');
} catch (e) {
  console.error('ERROR  Migration failed:', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
