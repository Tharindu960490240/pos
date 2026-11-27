// Categories and tax rates – small lookup tables.
import { Router } from 'express';
import { query, tx } from '../db.js';
import { requireRole } from '../middleware/auth.js';
import { badRequest, buildUpdate, notFound, pick } from '../utils/http.js';

export const categories = Router();

categories.get('/', async (_req, res) => {
  const { rows } = await query(
    `SELECT c.*, COUNT(p.id)::int AS product_count
       FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.active
      GROUP BY c.id ORDER BY c.sort_order, c.name`,
  );
  res.json(rows);
});

categories.post('/', requireRole('manager'), async (req, res) => {
  const { name, color = '#64748B', icon = 'Inventory2', sort_order = 0 } = req.body || {};
  if (!/^[A-Za-z0-9]{1,40}$/.test(icon)) throw badRequest('Icon must be a Material UI icon name');
  if (!name?.trim()) throw badRequest('Name is required');
  const { rows } = await query(
    'INSERT INTO categories (name, color, icon, sort_order) VALUES ($1,$2,$3,$4) RETURNING *',
    [name.trim(), color, icon, sort_order],
  );
  res.status(201).json(rows[0]);
});

categories.put('/:id', requireRole('manager'), async (req, res) => {
  const fields = pick(req.body, ['name', 'color', 'icon', 'sort_order']);
  if (!Object.keys(fields).length) throw badRequest('Nothing to update');
  if ('icon' in fields && !/^[A-Za-z0-9]{1,40}$/.test(fields.icon)) throw badRequest('Icon must be a Material UI icon name');
  const { sql, values, next } = buildUpdate(fields);
  const { rows } = await query(`UPDATE categories SET ${sql} WHERE id = $${next} RETURNING *`, [...values, req.params.id]);
  if (!rows[0]) throw notFound('Category not found');
  res.json(rows[0]);
});

categories.delete('/:id', requireRole('admin'), async (req, res) => {
  const { rowCount } = await query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  if (!rowCount) throw notFound('Category not found');
  res.json({ ok: true });
});

export const taxRates = Router();

taxRates.get('/', async (_req, res) => {
  const { rows } = await query('SELECT * FROM tax_rates ORDER BY is_default DESC, rate DESC, name');
  res.json(rows);
});

async function setDefault(client, id) {
  await client.query('UPDATE tax_rates SET is_default = (id = $1)', [id]);
}

taxRates.post('/', requireRole('admin'), async (req, res) => {
  const { name, rate, is_default = false } = req.body || {};
  if (!name?.trim()) throw badRequest('Name is required');
  if (isNaN(Number(rate)) || rate < 0 || rate > 100) throw badRequest('Rate must be between 0 and 100');
  const row = await tx(async (c) => {
    const { rows } = await c.query('INSERT INTO tax_rates (name, rate) VALUES ($1,$2) RETURNING *', [name.trim(), rate]);
    if (is_default) await setDefault(c, rows[0].id);
    return { ...rows[0], is_default: !!is_default };
  });
  res.status(201).json(row);
});

taxRates.put('/:id', requireRole('admin'), async (req, res) => {
  const fields = pick(req.body, ['name', 'rate']);
  const row = await tx(async (c) => {
    let current;
    if (Object.keys(fields).length) {
      const { sql, values, next } = buildUpdate(fields);
      ({ rows: [current] } = await c.query(`UPDATE tax_rates SET ${sql} WHERE id = $${next} RETURNING *`, [...values, req.params.id]));
    } else {
      ({ rows: [current] } = await c.query('SELECT * FROM tax_rates WHERE id = $1', [req.params.id]));
    }
    if (!current) throw notFound('Tax rate not found');
    if (req.body?.is_default) await setDefault(c, current.id);
    return { ...current, is_default: req.body?.is_default ?? current.is_default };
  });
  res.json(row);
});

taxRates.delete('/:id', requireRole('admin'), async (req, res) => {
  const { rowCount } = await query('DELETE FROM tax_rates WHERE id = $1', [req.params.id]);
  if (!rowCount) throw notFound('Tax rate not found');
  res.json({ ok: true });
});
