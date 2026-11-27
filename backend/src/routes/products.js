import { Router } from 'express';
import { query, tx } from '../db.js';
import { requireRole } from '../middleware/auth.js';
import { badRequest, buildUpdate, notFound, paging, pick } from '../utils/http.js';

const r = Router();

const FIELDS = ['sku', 'barcode', 'name', 'description', 'category_id', 'tax_rate_id', 'price', 'cost',
  'track_stock', 'unit', 'image_url', 'active', 'sold_by_weight'];

const SELECT = `
  SELECT p.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
         t.name AS tax_name, COALESCE(t.rate, 0) AS tax_rate
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN tax_rates  t ON t.id = p.tax_rate_id`;

const SORTABLE = { name: 'p.name', sku: 'p.sku', price: 'p.price', stock: 'p.stock', category_name: 'c.name', created_at: 'p.created_at' };

// GET /products?search=&category_id=&active=&low_stock=&page=&pageSize=&sort=name&order=asc
r.get('/', async (req, res) => {
  const { page, pageSize, offset } = paging(req.query, { pageSize: 50 });
  const where = [];
  const params = [];
  if (req.query.search) {
    params.push(`%${req.query.search.toLowerCase()}%`);
    where.push(`(lower(p.name) LIKE $${params.length} OR lower(p.sku) LIKE $${params.length} OR p.barcode LIKE $${params.length})`);
  }
  if (req.query.category_id) { params.push(req.query.category_id); where.push(`p.category_id = $${params.length}`); }
  if (req.query.active !== undefined && req.query.active !== '') { params.push(req.query.active === 'true'); where.push(`p.active = $${params.length}`); }
  if (req.query.low_stock === 'true') where.push('p.track_stock AND p.stock <= (SELECT low_stock_threshold FROM settings WHERE id = 1)');

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sort = SORTABLE[req.query.sort] || 'p.name';
  const order = req.query.order === 'desc' ? 'DESC' : 'ASC';

  const [{ rows }, { rows: [{ count }] }] = await Promise.all([
    query(`${SELECT} ${whereSql} ORDER BY ${sort} ${order}, p.id LIMIT ${pageSize} OFFSET ${offset}`, params),
    query(`SELECT COUNT(*) FROM products p LEFT JOIN categories c ON c.id = p.category_id ${whereSql}`, params),
  ]);
  res.json({ rows, total: count, page, pageSize });
});

// Exact barcode / SKU lookup for scanners.
r.get('/lookup/:code', async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE p.active AND (p.barcode = $1 OR lower(p.sku) = lower($1)) LIMIT 1`, [req.params.code]);
  if (!rows[0]) throw notFound('No product with that barcode');
  res.json(rows[0]);
});

r.get('/:id', async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE p.id = $1`, [req.params.id]);
  if (!rows[0]) throw notFound('Product not found');
  const { rows: movements } = await query(
    `SELECT m.*, u.name AS user_name FROM stock_movements m LEFT JOIN users u ON u.id = m.user_id
      WHERE product_id = $1 ORDER BY m.created_at DESC LIMIT 50`, [req.params.id]);
  res.json({ ...rows[0], movements });
});

function validate(f, isCreate) {
  if (isCreate || 'name' in f) if (!String(f.name || '').trim()) throw badRequest('Name is required');
  if (isCreate || 'sku' in f) if (!String(f.sku || '').trim()) throw badRequest('SKU is required');
  for (const k of ['price', 'cost']) if (k in f && (isNaN(Number(f[k])) || Number(f[k]) < 0)) throw badRequest(`${k} must be a positive number`);
  if (f.barcode === '') f.barcode = null;
  if (f.category_id === '') f.category_id = null;
  if (f.tax_rate_id === '') f.tax_rate_id = null;
}

r.post('/', requireRole('manager'), async (req, res) => {
  const f = pick(req.body, FIELDS);
  validate(f, true);
  const stock = Math.round((Number(req.body.stock) || 0) * 1000) / 1000;
  const product = await tx(async (c) => {
    const keys = [...Object.keys(f), 'stock'];
    const vals = [...Object.values(f), stock];
    const { rows } = await c.query(
      `INSERT INTO products (${keys.join(',')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(',')}) RETURNING id`, vals);
    if (stock) await c.query(
      `INSERT INTO stock_movements (product_id, change, reason, reference, user_id) VALUES ($1,$2,'restock','Opening stock',$3)`,
      [rows[0].id, stock, req.user.id]);
    return rows[0];
  });
  const { rows } = await query(`${SELECT} WHERE p.id = $1`, [product.id]);
  res.status(201).json(rows[0]);
});

r.put('/:id', requireRole('manager'), async (req, res) => {
  const f = pick(req.body, FIELDS);
  validate(f, false);
  if (!Object.keys(f).length) throw badRequest('Nothing to update');
  const { sql, values, next } = buildUpdate(f);
  const { rowCount } = await query(`UPDATE products SET ${sql}, updated_at = now() WHERE id = $${next}`, [...values, req.params.id]);
  if (!rowCount) throw notFound('Product not found');
  const { rows } = await query(`${SELECT} WHERE p.id = $1`, [req.params.id]);
  res.json(rows[0]);
});

// POST /products/:id/stock { change: +10 | -3, reason: 'restock'|'adjustment'|'damage', note }
r.post('/:id/stock', requireRole('manager'), async (req, res) => {
  const change = Math.round(Number(req.body?.change) * 1000) / 1000;
  const reason = ['restock', 'adjustment', 'damage', 'count'].includes(req.body?.reason) ? req.body.reason : 'adjustment';
  if (!change || !isFinite(change)) throw badRequest('Change must be a non-zero number');
  const row = await tx(async (c) => {
    const { rows } = await c.query('UPDATE products SET stock = stock + $1, updated_at = now() WHERE id = $2 RETURNING id, stock', [change, req.params.id]);
    if (!rows[0]) throw notFound('Product not found');
    await c.query('INSERT INTO stock_movements (product_id, change, reason, reference, user_id) VALUES ($1,$2,$3,$4,$5)',
      [req.params.id, change, reason, req.body?.note || null, req.user.id]);
    return rows[0];
  });
  res.json(row);
});

// Give a product an in-store barcode (EAN-13 starting with 2 = reserved for internal use, never clashes with
// manufacturer barcodes). Useful for loose items, deli, bakery and anything you label yourself.
function ean13(body12) {
  const sum = [...body12].reduce((a, d, i) => a + Number(d) * (i % 2 ? 3 : 1), 0);
  return body12 + ((10 - (sum % 10)) % 10);
}
r.post('/:id/barcode', requireRole('manager'), async (req, res) => {
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = ean13('2' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0'));
    const { rows: [clash] } = await query('SELECT 1 FROM products WHERE barcode = $1', [code]);
    if (clash) continue;
    const { rowCount } = await query('UPDATE products SET barcode = $1, updated_at = now() WHERE id = $2', [code, req.params.id]);
    if (!rowCount) throw notFound('Product not found');
    const { rows } = await query(`${SELECT} WHERE p.id = $1`, [req.params.id]);
    return res.json(rows[0]);
  }
  throw badRequest('Could not create a unique barcode, please try again');
});

r.delete('/:id', requireRole('admin'), async (req, res) => {
  // Products that appear on past sales are archived instead of deleted to keep history intact.
  const { rows: [{ count }] } = await query('SELECT COUNT(*) FROM sale_items WHERE product_id = $1', [req.params.id]);
  if (count > 0) {
    await query('UPDATE products SET active = false, updated_at = now() WHERE id = $1', [req.params.id]);
    return res.json({ ok: true, archived: true });
  }
  const { rowCount } = await query('DELETE FROM products WHERE id = $1', [req.params.id]);
  if (!rowCount) throw notFound('Product not found');
  res.json({ ok: true, archived: false });
});

export default r;
