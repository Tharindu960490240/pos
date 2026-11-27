import pg from 'pg';
import 'dotenv/config';

// Return NUMERIC columns as JS numbers instead of strings (money fits safely in a double at 2dp).
pg.types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));
// DATE columns stay as 'YYYY-MM-DD' strings – no time-zone shifting.
pg.types.setTypeParser(1082, (v) => v);
// COUNT(*) etc. come back as int8 – convert to number.
pg.types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10)));

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.warn('[db] DATABASE_URL is not set – database calls will fail.');
}

// Hosted Postgres (Neon, Supabase, Vercel Postgres, RDS…) needs SSL; local usually doesn't.
const useSSL =
  process.env.DATABASE_SSL === 'true' ||
  (process.env.DATABASE_SSL !== 'false' && /sslmode=require|neon\.tech|supabase|vercel-storage|amazonaws/.test(connectionString || ''));

// Re-use the pool across serverless invocations (Vercel keeps the module warm).
const globalForPg = globalThis;
export const pool =
  globalForPg.__posPool ||
  new pg.Pool({
    connectionString,
    ssl: useSSL ? { rejectUnauthorized: false } : undefined,
    max: Number(process.env.DATABASE_POOL_MAX || (process.env.VERCEL ? 3 : 10)),
    idleTimeoutMillis: 10_000,
  });
globalForPg.__posPool = pool;

export const query = (text, params) => pool.query(text, params);

/** Run `fn(client)` inside a transaction. */
export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
