import { Router } from 'express';
import { query, tx } from '../db.js';
import { requireRole } from '../middleware/auth.js';
import { badRequest, notFound, paging } from '../utils/http.js';
import { priceCart, roundMoney } from '../utils/money.js';
import crypto from 'node:crypto';
import { appUrl, getSettings, logoUrl } from '../services/accounts.js';
import { receiptEmail, receiptSms } from '../services/emailTemplates.js';
import { sendEmail, sendSms } from '../services/messaging.js';

const r = Router();
const METHODS = ['cash', 'card', 'mobile', 'bank', 'other'];

// GET /sales?search=&status=&payment_method=&from=YYYY-MM-DD&to=YYYY-MM-DD&user_id=&page=&pageSize=
r.get('/', async (req, res) => {
  const { page, pageSize, offset } = paging(req.query, { pageSize: 25 });
  const where = [];
  const params = [];
  const add = (sql, v) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)); };
  if (req.query.search) add(`(lower(s.invoice_no) LIKE ? OR lower(coalesce(c.name,'')) LIKE $${params.length + 1})`, `%${req.query.search.toLowerCase()}%`);
  if (req.query.status) add('s.status = ?', req.query.status);
  if (req.query.payment_method) add('s.payment_method = ?', req.query.payment_method);
  if (req.query.user_id) add('s.user_id = ?', req.query.user_id);
  // Date filters are interpreted in the shop's time zone.
  const tz = `(SELECT timezone FROM settings WHERE id = 1)`;
  if (req.query.from) add(`(s.created_at AT TIME ZONE ${tz})::date >= ?::date`, req.query.from);
  if (req.query.to) add(`(s.created_at AT TIME ZONE ${tz})::date <= ?::date`, req.query.to);
  // Cashiers only see their own sales.
  if (req.user.role === 'cashier') add('s.user_id = ?', req.user.id);

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = `FROM sales s LEFT JOIN customers c ON c.id = s.customer_id LEFT JOIN users u ON u.id = s.user_id ${whereSql}`;
  const [{ rows }, { rows: [agg] }] = await Promise.all([
    query(`SELECT s.*, c.name AS customer_name, u.name AS cashier_name,
                  (SELECT COALESCE(SUM(qty),0) FROM sale_items WHERE sale_id = s.id) AS item_count
             ${from} ORDER BY s.created_at DESC LIMIT ${pageSize} OFFSET ${offset}`, params),
    query(`SELECT COUNT(*) AS count, COALESCE(SUM(s.total) FILTER (WHERE s.status='completed'),0) AS revenue ${from}`, params),
  ]);
  res.json({ rows, total: agg.count, revenue: agg.revenue, page, pageSize });
});

async function loadSale(id) {
  const { rows } = await query(
    `SELECT s.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
            u.name AS cashier_name
       FROM sales s LEFT JOIN customers c ON c.id = s.customer_id LEFT JOIN users u ON u.id = s.user_id
      WHERE s.id = $1`, [id]);
  if (!rows[0]) throw notFound('Sale not found');
  const { rows: items } = await query('SELECT * FROM sale_items WHERE sale_id = $1 ORDER BY id', [id]);
  return { ...rows[0], items };
}

async function loadOwnSale(req) {
  const sale = await loadSale(req.params.id);
  // Cashiers can only open their own sales.
  if (req.user.role === 'cashier' && sale.user_id !== req.user.id) throw notFound('Sale not found');
  return sale;
}

r.get('/:id', async (req, res) => res.json(await loadOwnSale(req)));

// ---- Send the receipt by email or SMS ---------------------------------------------------
const receiptLink = (req, sale) => `${appUrl(req)}/r/${sale.receipt_token}`;

r.post('/:id/email', async (req, res) => {
  const sale = await loadOwnSale(req);
  const to = String(req.body?.to || sale.customer_email || '').trim();
  if (!/^\S+@\S+\.\S+$/.test(to)) throw badRequest('Enter a valid email address');
  const settings = await getSettings();
  const mail = receiptEmail(settings, { sale, link: receiptLink(req, sale), logoUrl: logoUrl(req, settings) });
  const result = await sendEmail({ to, ...mail, kind: 'receipt', userId: req.user.id, fromName: settings.company_name, replyTo: settings.email || undefined });
  if (result.status === 'failed') throw badRequest(`Email could not be sent: ${result.error}`);
  res.json({ ...result, to });
});

r.post('/:id/sms', async (req, res) => {
  const sale = await loadOwnSale(req);
  const to = String(req.body?.to || sale.customer_phone || '').trim();
  if (to.replace(/\D/g, '').length < 7) throw badRequest('Enter a valid phone number, with country code (e.g. +61…)');
  const settings = await getSettings();
  const result = await sendSms({ to, message: receiptSms(settings, { sale, link: receiptLink(req, sale) }), kind: 'receipt', userId: req.user.id });
  if (result.status === 'failed') throw badRequest(`SMS to ${result.to} could not be sent: ${result.error}`);
  res.json(result);
});

/**
 * POST /sales
 * { items: [{ product_id, qty, discount? }], customer_id?, discount?, payment_method, amount_tendered?, note? }
 * Prices and tax are always taken from the database, never trusted from the client.
 */
r.post('/', async (req, res) => {
  const body = req.body || {};
  const items = Array.isArray(body.items) ? body.items.filter((i) => Number(i.qty) > 0) : [];
  if (!items.length) throw badRequest('Cart is empty');
  const method = METHODS.includes(body.payment_method) ? body.payment_method : 'cash';

  const saleId = await tx(async (c) => {
    const { rows: [settings] } = await c.query('SELECT * FROM settings WHERE id = 1');
    const ids = [...new Set(items.map((i) => Number(i.product_id)))];
    const { rows: products } = await c.query(
      `SELECT p.*, COALESCE(t.rate,0) AS tax_rate FROM products p LEFT JOIN tax_rates t ON t.id = p.tax_rate_id
        WHERE p.id = ANY($1::int[]) FOR UPDATE OF p`, [ids]);
    const byId = new Map(products.map((p) => [p.id, p]));

    const lines = items.map((i) => {
      const p = byId.get(Number(i.product_id));
      if (!p || !p.active) throw badRequest(`Product ${i.product_id} is not available`);
      const qty = p.sold_by_weight ? Math.round(Number(i.qty) * 1000) / 1000 : Math.round(Number(i.qty));
      if (!(qty > 0)) throw badRequest(`Enter a quantity for "${p.name}"`);
      if (p.track_stock && p.stock < qty && process.env.ALLOW_NEGATIVE_STOCK !== 'true') {
        throw badRequest(`Not enough stock for "${p.name}" (only ${Number(p.stock)} ${p.unit} left)`);
      }
      return { product_id: p.id, name: p.sold_by_weight ? `${p.name} (${p.unit})` : p.name, sku: p.sku, qty, unit_price: Number(p.price),
        discount: Math.max(0, Number(i.discount) || 0), tax_rate: Number(p.tax_rate), track: p.track_stock };
    });

    const totals = priceCart(lines, { cartDiscount: body.discount, taxInclusive: settings.tax_inclusive, currency: settings.currency });
    const tendered = method === 'cash' ? roundMoney(Number(body.amount_tendered ?? totals.total), settings.currency) : totals.total;
    if (tendered < totals.total) throw badRequest('Amount tendered is less than the total');

    // Sequential, human-friendly invoice numbers: INV-000123
    const { rows: [{ n }] } = await c.query(`SELECT nextval('invoice_seq') AS n`);
    const invoiceNo = `${settings.invoice_prefix}${String(n).padStart(6, '0')}`;

    // Food shops: a short order number that starts again at 1 every day (in the shop's time zone).
    let orderNumber = null;
    const orderType = settings.order_types && ['dine_in', 'takeaway', 'delivery'].includes(body.order_type) ? body.order_type : null;
    if (settings.order_types) {
      await c.query('SELECT pg_advisory_xact_lock(424242)');
      const { rows: [{ next }] } = await c.query(
        `SELECT COALESCE(MAX(order_number), 0) + 1 AS next FROM sales
          WHERE (created_at AT TIME ZONE $1)::date = (now() AT TIME ZONE $1)::date`, [settings.timezone]);
      orderNumber = next;
    }

    const { rows: [sale] } = await c.query(
      `INSERT INTO sales (invoice_no, customer_id, user_id, subtotal, discount, tax_total, total,
                          amount_tendered, change_due, payment_method, currency, note, order_type, order_number, order_ref, receipt_token)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
      [invoiceNo, body.customer_id || null, req.user.id, totals.subtotal, totals.discount, totals.taxTotal, totals.total,
        tendered, roundMoney(tendered - totals.total, settings.currency), method, settings.currency, body.note || null,
        orderType, orderNumber, String(body.order_ref || '').trim().slice(0, 60) || null, crypto.randomBytes(18).toString('base64url')]);

    for (const l of totals.lines) {
      await c.query(
        `INSERT INTO sale_items (sale_id, product_id, name, sku, qty, unit_price, discount, tax_rate, tax_amount, line_total)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [sale.id, l.product_id, l.name, l.sku, l.qty, l.unit_price, l.discount, l.tax_rate, l.tax_amount, l.line_total]);
      if (l.track) {
        await c.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [l.qty, l.product_id]);
        await c.query(`INSERT INTO stock_movements (product_id, change, reason, reference, user_id) VALUES ($1,$2,'sale',$3,$4)`,
          [l.product_id, -l.qty, invoiceNo, req.user.id]);
      }
    }
    // 1 loyalty point per whole currency unit spent.
    if (body.customer_id) await c.query('UPDATE customers SET loyalty_points = loyalty_points + $1 WHERE id = $2',
      [Math.floor(totals.total), body.customer_id]);
    return sale.id;
  });

  res.status(201).json(await loadSale(saleId));
});

// Full refund: restock items and mark sale refunded.
r.post('/:id/refund', requireRole('manager'), async (req, res) => {
  await tx(async (c) => {
    const { rows: [sale] } = await c.query('SELECT * FROM sales WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (!sale) throw notFound('Sale not found');
    if (sale.status !== 'completed') throw badRequest(`Sale is already ${sale.status}`);
    const { rows: items } = await c.query(
      `SELECT si.*, p.track_stock FROM sale_items si LEFT JOIN products p ON p.id = si.product_id WHERE sale_id = $1`, [sale.id]);
    for (const it of items) {
      if (it.product_id && it.track_stock) {
        await c.query('UPDATE products SET stock = stock + $1 WHERE id = $2', [it.qty, it.product_id]);
        await c.query(`INSERT INTO stock_movements (product_id, change, reason, reference, user_id) VALUES ($1,$2,'refund',$3,$4)`,
          [it.product_id, it.qty, sale.invoice_no, req.user.id]);
      }
    }
    if (sale.customer_id) await c.query('UPDATE customers SET loyalty_points = GREATEST(0, loyalty_points - $1) WHERE id = $2',
      [Math.floor(sale.total), sale.customer_id]);
    await c.query(`UPDATE sales SET status = 'refunded', note = COALESCE(note || E'\\n', '') || $2 WHERE id = $1`,
      [sale.id, `Refunded: ${req.body?.reason || 'no reason given'}`]);
  });
  res.json(await loadSale(req.params.id));
});

export default r;
