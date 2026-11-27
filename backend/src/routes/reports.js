import { Router } from 'express';
import { query } from '../db.js';

const r = Router();

/**
 * GET /reports/dashboard?days=30
 * All date bucketing happens in the shop's own time zone (settings.timezone),
 * so "today" means today where the shop is, wherever the server runs.
 */
r.get('/dashboard', async (req, res) => {
  const days = Math.min(365, Math.max(7, parseInt(req.query.days, 10) || 30));
  const { rows: [{ timezone, low_stock_threshold }] } = await query('SELECT timezone, low_stock_threshold FROM settings WHERE id = 1');
  const tz = timezone || 'UTC';
  const done = `status = 'completed'`;

  const [kpi, daily, hourly, topProducts, byCategory, byMethod, lowStock, recent, cashiers] = await Promise.all([
    query(
      `WITH b AS (SELECT (now() AT TIME ZONE $1)::date AS today)
       SELECT
         COALESCE(SUM(total) FILTER (WHERE (created_at AT TIME ZONE $1)::date = b.today), 0) AS today_revenue,
         COUNT(*)            FILTER (WHERE (created_at AT TIME ZONE $1)::date = b.today)      AS today_orders,
         COALESCE(SUM(total) FILTER (WHERE (created_at AT TIME ZONE $1)::date = b.today - 1), 0) AS yesterday_revenue,
         COALESCE(SUM(total) FILTER (WHERE (created_at AT TIME ZONE $1)::date > b.today - $2::int), 0) AS period_revenue,
         COUNT(*)            FILTER (WHERE (created_at AT TIME ZONE $1)::date > b.today - $2::int)      AS period_orders,
         COALESCE(SUM(total) FILTER (WHERE (created_at AT TIME ZONE $1)::date <= b.today - $2::int
                                       AND (created_at AT TIME ZONE $1)::date > b.today - 2 * $2::int), 0) AS prev_period_revenue,
         COALESCE(SUM(tax_total) FILTER (WHERE (created_at AT TIME ZONE $1)::date > b.today - $2::int), 0) AS period_tax
       FROM sales, b WHERE ${done} GROUP BY b.today`, [tz, days]),
    query(
      `SELECT d::date AS day, COALESCE(SUM(s.total),0) AS revenue, COUNT(s.id) AS orders
         FROM generate_series((now() AT TIME ZONE $1)::date - ($2::int - 1), (now() AT TIME ZONE $1)::date, '1 day') d
         LEFT JOIN sales s ON s.${done} AND (s.created_at AT TIME ZONE $1)::date = d::date
        GROUP BY d ORDER BY d`, [tz, days]),
    query(
      `SELECT EXTRACT(HOUR FROM created_at AT TIME ZONE $1)::int AS hour, COUNT(*) AS orders, SUM(total) AS revenue
         FROM sales WHERE ${done} AND created_at > now() - ($2::int || ' days')::interval
        GROUP BY 1 ORDER BY 1`, [tz, days]),
    query(
      `SELECT si.product_id, si.name, SUM(si.qty) AS qty, SUM(si.line_total) AS revenue
         FROM sale_items si JOIN sales s ON s.id = si.sale_id
        WHERE s.${done} AND s.created_at > now() - ($1::int || ' days')::interval
        GROUP BY si.product_id, si.name ORDER BY revenue DESC LIMIT 8`, [days]),
    query(
      `SELECT COALESCE(c.name, 'Uncategorised') AS name, COALESCE(c.color, '#94A3B8') AS color, SUM(si.line_total) AS revenue
         FROM sale_items si JOIN sales s ON s.id = si.sale_id
         LEFT JOIN products p ON p.id = si.product_id LEFT JOIN categories c ON c.id = p.category_id
        WHERE s.${done} AND s.created_at > now() - ($1::int || ' days')::interval
        GROUP BY 1, 2 ORDER BY revenue DESC`, [days]),
    query(
      `SELECT payment_method AS method, COUNT(*) AS orders, SUM(total) AS revenue
         FROM sales WHERE ${done} AND created_at > now() - ($1::int || ' days')::interval
        GROUP BY 1 ORDER BY revenue DESC`, [days]),
    query(
      `SELECT p.id, p.name, p.sku, p.stock, c.name AS category_name FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.active AND p.track_stock AND p.stock <= $1 ORDER BY p.stock, p.name LIMIT 10`, [low_stock_threshold]),
    query(
      `SELECT s.id, s.invoice_no, s.total, s.status, s.payment_method, s.created_at, c.name AS customer_name
         FROM sales s LEFT JOIN customers c ON c.id = s.customer_id ORDER BY s.created_at DESC LIMIT 8`),
    query(
      `SELECT u.name, COUNT(s.id) AS orders, COALESCE(SUM(s.total),0) AS revenue
         FROM sales s JOIN users u ON u.id = s.user_id
        WHERE s.${done} AND s.created_at > now() - ($1::int || ' days')::interval
        GROUP BY u.name ORDER BY revenue DESC`, [days]),
  ]);

  const k = kpi.rows[0] || {};
  res.json({
    days,
    kpis: {
      ...k,
      avg_order_value: k.period_orders ? k.period_revenue / k.period_orders : 0,
      low_stock_count: lowStock.rows.length,
    },
    daily: daily.rows,
    hourly: hourly.rows,
    topProducts: topProducts.rows,
    byCategory: byCategory.rows,
    byMethod: byMethod.rows,
    lowStock: lowStock.rows,
    recent: recent.rows,
    cashiers: cashiers.rows,
  });
});

export default r;
