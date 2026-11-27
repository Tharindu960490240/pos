/**
 * Keeps a demo fresh: moves every timestamp forward so the most recent sale is "now".
 * Handy for a hosted demo seeded weeks ago.   npm run db:refresh-dates
 */
import { pool } from '../src/db.js';

const { rows: [{ gap }] } = await pool.query(
  `SELECT EXTRACT(EPOCH FROM (now() - MAX(created_at)))::bigint AS gap FROM sales`);
if (!gap || gap < 3600) {
  console.log('Data is already current.');
} else {
  const shift = `make_interval(secs => ${Number(gap) - 300})`;
  await pool.query(`BEGIN;
    UPDATE sales           SET created_at = created_at + ${shift};
    UPDATE stock_movements SET created_at = created_at + ${shift};
    UPDATE customers       SET created_at = created_at + ${shift};
    UPDATE products        SET created_at = created_at + ${shift};
    COMMIT;`);
  console.log(`OK  Shifted demo data forward by ${(gap / 86400).toFixed(1)} days`);
}
await pool.end();
