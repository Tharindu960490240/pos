import { Router } from 'express';
import { query } from '../db.js';
import { requireRole } from '../middleware/auth.js';
import { badRequest, buildUpdate, notFound, paging, pick } from '../utils/http.js';

const r = Router();
const FIELDS = ['name', 'email', 'phone', 'address', 'country', 'notes', 'loyalty_points'];

const SELECT = `
  SELECT c.*, COALESCE(s.visits, 0)::int AS visits, COALESCE(s.total_spent, 0) AS total_spent, s.last_visit
    FROM customers c
    LEFT JOIN (
      SELECT customer_id, COUNT(*) AS visits, SUM(total) AS total_spent, MAX(created_at) AS last_visit
        FROM sales WHERE status = 'completed' GROUP BY customer_id
    ) s ON s.customer_id = c.id`;

const SORTABLE = { name: 'c.name', total_spent: 'total_spent', visits: 'visits', last_visit: 'last_visit', loyalty_points: 'c.loyalty_points', created_at: 'c.created_at' };

r.get('/', async (req, res) => {
  const { page, pageSize, offset } = paging(req.query, { pageSize: 50 });
  const params = [];
  let where = '';
  if (req.query.search) {
    params.push(`%${req.query.search.toLowerCase()}%`);
    where = `WHERE lower(c.name) LIKE $1 OR lower(coalesce(c.email,'')) LIKE $1 OR coalesce(c.phone,'') LIKE $1`;
  }
  const sort = SORTABLE[req.query.sort] || 'c.name';
  const order = req.query.order === 'desc' ? 'DESC NULLS LAST' : 'ASC NULLS LAST';
  const [{ rows }, { rows: [{ count }] }] = await Promise.all([
    query(`${SELECT} ${where} ORDER BY ${sort} ${order}, c.id LIMIT ${pageSize} OFFSET ${offset}`, params),
    query(`SELECT COUNT(*) FROM customers c ${where}`, params),
  ]);
  res.json({ rows, total: count, page, pageSize });
});

r.get('/:id', requireRole('manager'), async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE c.id = $1`, [req.params.id]);
  if (!rows[0]) throw notFound('Customer not found');
  const { rows: sales } = await query(
    `SELECT id, invoice_no, total, status, payment_method, created_at FROM sales
      WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 25`, [req.params.id]);
  res.json({ ...rows[0], sales });
});

r.post('/', async (req, res) => {
  const f = pick(req.body, FIELDS);
  if (!String(f.name || '').trim()) throw badRequest('Name is required');
  const keys = Object.keys(f);
  const { rows } = await query(
    `INSERT INTO customers (${keys.join(',')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(',')}) RETURNING *`,
    Object.values(f));
  res.status(201).json({ ...rows[0], visits: 0, total_spent: 0, last_visit: null });
});

r.put('/:id', requireRole('manager'), async (req, res) => {
  const f = pick(req.body, FIELDS);
  if ('name' in f && !String(f.name || '').trim()) throw badRequest('Name is required');
  if (!Object.keys(f).length) throw badRequest('Nothing to update');
  const { sql, values, next } = buildUpdate(f);
  const { rows } = await query(`UPDATE customers SET ${sql} WHERE id = $${next} RETURNING id`, [...values, req.params.id]);
  if (!rows[0]) throw notFound('Customer not found');
  const { rows: [out] } = await query(`${SELECT} WHERE c.id = $1`, [req.params.id]);
  res.json(out);
});

r.delete('/:id', requireRole('manager'), async (req, res) => {
  const { rowCount } = await query('DELETE FROM customers WHERE id = $1', [req.params.id]);
  if (!rowCount) throw notFound('Customer not found');
  res.json({ ok: true });
});

export default r;
