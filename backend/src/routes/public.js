// Public, read-only endpoints (no sign-in). Only things a customer is meant to see.
import { Router } from 'express';
import { query } from '../db.js';
import { notFound } from '../utils/http.js';

const r = Router();

// GET /api/public/receipts/:token – the e-receipt link sent by email/SMS.
// Tokens are long random strings, so receipts can't be guessed by number.
r.get('/receipts/:token', async (req, res) => {
  if (!/^[\w-]{16,}$/.test(req.params.token)) throw notFound('Receipt not found');
  const { rows: [sale] } = await query(
    `SELECT s.id, s.invoice_no, s.subtotal, s.discount, s.tax_total, s.total, s.amount_tendered, s.change_due,
            s.payment_method, s.status, s.currency, s.created_at, s.order_type, s.order_number, s.order_ref,
            c.name AS customer_name, split_part(u.name, ' ', 1) AS cashier_name
       FROM sales s LEFT JOIN customers c ON c.id = s.customer_id LEFT JOIN users u ON u.id = s.user_id
      WHERE s.receipt_token = $1`, [req.params.token]);
  if (!sale) throw notFound('Receipt not found');
  const [{ rows: items }, { rows: [settings] }] = await Promise.all([
    query('SELECT id, name, qty, unit_price, discount, tax_rate, tax_amount, line_total FROM sale_items WHERE sale_id = $1 ORDER BY id', [sale.id]),
    query(`SELECT company_name, legal_name, tagline, logo, primary_color, secondary_color, phone, email, website,
                  address_line1, address_line2, city, state, postal_code, country, tax_id_label, tax_id,
                  currency, locale, timezone, tax_inclusive, receipt_header, receipt_footer, receipt_show_logo,
                  receipt_barcode, receipt_paper, business_type, order_types FROM settings WHERE id = 1`),
  ]);
  delete sale.id;
  res.set('Cache-Control', 'no-store');
  res.json({ sale: { ...sale, items }, settings });
});

export default r;
