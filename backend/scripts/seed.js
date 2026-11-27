/**
 * Fills the database with realistic demo data.
 *
 *   npm run db:seed                      # Australian demo store (default)
 *   SEED_COUNTRY=GB npm run db:seed      # UK store: GBP, VAT, en-GB, Europe/London …
 *   npm run db:seed -- --force           # wipe existing data first
 *   SEED_DAYS=180 npm run db:seed        # history length (default 120 days)
 *   SEED_TYPE=food npm run db:seed       # food stall / takeaway demo instead of a grocery store
 *
 * Supported SEED_COUNTRY values: AU NZ US CA GB DE FR IN LK AE SG JP ZA BR MX
 */
import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';
import { priceCart, roundMoney } from '../src/utils/money.js';
import crypto from 'node:crypto';
import { CATALOG, COUNTRY_PRESETS, FIRST_NAMES, FOOD_CATALOG, LAST_NAMES, STAFF, demoLogo, demoLogoLetter } from './seed-data.js';

const COUNTRY = (process.env.SEED_COUNTRY || 'AU').toUpperCase();
const P = COUNTRY_PRESETS[COUNTRY];
if (!P) { console.error(`Unknown SEED_COUNTRY ${COUNTRY}. Use one of: ${Object.keys(COUNTRY_PRESETS).join(' ')}`); process.exit(1); }
const DAYS = parseInt(process.env.SEED_DAYS || '120', 10);
const FORCE = process.argv.includes('--force');
const TYPE = (process.env.SEED_TYPE || 'grocery').toLowerCase() === 'food' ? 'food' : 'grocery';

// Everything that differs between the two demo shops.
const SHOP = TYPE === 'food' ? {
  name: 'Spice Street Kitchen', legal: 'Spice Street Kitchen Pty Ltd', tagline: 'Street food, made fresh.',
  logo: demoLogoLetter('S', '#DC2626', '#F59E0B'), primary: '#DC2626', secondary: '#F59E0B',
  email: 'hello@spicestreet.example', website: 'www.spicestreet.example', prefix: 'SSK-',
  header: 'Open daily · 11am – 10pm', footer: 'Thank you! Please wait for your order number to be called.',
  catalog: FOOD_CATALOG, businessType: 'food', orderTypes: true, kitchenTicket: true, trackStock: false, paper: '80mm',
  hours: [[11, 6], [12, 16], [13, 14], [14, 6], [15, 3], [16, 3], [17, 7], [18, 14], [19, 15], [20, 9], [21, 4]],
  lines: [[1, 30], [2, 32], [3, 20], [4, 10], [5, 5], [6, 3]], perDay: [35, 60],
} : {
  name: 'Nova Mart', legal: 'Nova Mart Retail Pty Ltd', tagline: 'Fresh. Fast. Friendly.',
  logo: demoLogo('#4F46E5', '#14B8A6'), primary: '#4F46E5', secondary: '#14B8A6',
  email: 'hello@novamart.example', website: 'www.novamart.example', prefix: 'NM-',
  header: 'Open 7 days · 7am – 10pm', footer: 'Thank you for shopping with us!\nReturns accepted within 30 days with receipt.',
  catalog: CATALOG, businessType: 'grocery', orderTypes: false, kitchenTicket: false, trackStock: true, paper: '80mm',
  hours: [[7, 3], [8, 6], [9, 7], [10, 7], [11, 9], [12, 13], [13, 11], [14, 7], [15, 7], [16, 9], [17, 13], [18, 12], [19, 8], [20, 5], [21, 3]],
  lines: [[1, 22], [2, 24], [3, 20], [4, 14], [5, 9], [6, 6], [8, 3], [10, 2]], perDay: [18, 30],
};
const PASSWORD = 'Admin@123';

// Deterministic PRNG so every seed gives the same data set.
let s = 20261128;
const rand = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const int = (a, b) => Math.floor(rand() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const weighted = (pairs) => { let x = rand() * pairs.reduce((a, [, w]) => a + w, 0); for (const [v, w] of pairs) { if ((x -= w) <= 0) return v; } return pairs[0][0]; };

function ean13(n) {
  const base = ('200' + String(n).padStart(9, '0')).slice(0, 12);
  const sum = [...base].reduce((a, d, i) => a + Number(d) * (i % 2 ? 3 : 1), 0);
  return base + ((10 - (sum % 10)) % 10);
}

// Convert a wall-clock time in the shop's time zone to a real UTC instant.
function zonedTime(y, m, d, hh, mm, tz) {
  const guess = new Date(Date.UTC(y, m, d, hh, mm, int(0, 59)));
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    .formatToParts(guess).map((p) => [p.type, p.value]));
  const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return new Date(guess.getTime() - (asUTC - guess.getTime()));
}

const price = (base) => {
  const v = base * P.scale;
  if (P.currency === 'JPY') return Math.round(v / 10) * 10;
  if (P.scale >= 50) return Math.max(5, Math.round(v / 5) * 5); // INR, LKR: multiples of 5
  if (P.scale >= 10) return Math.max(1, Math.round(v));         // ZAR, MXN: whole units
  return roundMoney(Math.max(0.1, Math.round(v * 10) / 10) - 0.01, P.currency); // 2.89-style shelf prices
};

const c = await pool.connect();
try {
  const { rows: [{ count }] } = await c.query('SELECT COUNT(*) FROM sales').catch(() => ({ rows: [{ count: 0 }] }));
  if (count > 0 && !FORCE) {
    console.log(`Database already has ${count} sales. Re-run with "npm run db:seed -- --force" to wipe and reseed.`);
    process.exit(0);
  }

  console.log(`Seeding ${SHOP.name} (${TYPE}) for ${COUNTRY} (${P.currency}, ${P.locale}, ${P.timezone}), ${DAYS} days of history…`);
  await c.query('BEGIN');
  await c.query(`TRUNCATE message_log, password_tokens, stock_movements, sale_items, sales, customers, products, categories, tax_rates, users RESTART IDENTITY CASCADE`);
  await c.query(`ALTER SEQUENCE invoice_seq RESTART WITH 1`);

  // ---- Settings / branding -------------------------------------------------
  await c.query(`DELETE FROM settings; INSERT INTO settings (id) VALUES (1)`);
  await c.query(
    `UPDATE settings SET company_name=$1, legal_name=$2, tagline=$3, logo=$4, primary_color=$5, secondary_color=$6,
       email=$7, phone=$8, website=$9, address_line1=$10, city=$11, state=$12, postal_code=$13, country=$14,
       tax_id_label=$15, tax_id=$16, currency=$17, locale=$18, timezone=$19, tax_inclusive=$20,
       receipt_header=$21, receipt_footer=$22, invoice_prefix=$23, low_stock_threshold=$24,
       business_type=$25, order_types=$26, kitchen_ticket=$27, receipt_paper=$28, theme_mode='dark' WHERE id=1`,
    [SHOP.name, SHOP.legal, SHOP.tagline, SHOP.logo, SHOP.primary, SHOP.secondary,
      SHOP.email, P.phone, SHOP.website, P.street, P.city, P.state, P.postal, COUNTRY,
      P.taxLabel, P.taxId, P.currency, P.locale, P.timezone, P.inclusive,
      SHOP.header, SHOP.footer, SHOP.prefix, 12, SHOP.businessType, SHOP.orderTypes, SHOP.kitchenTicket, SHOP.paper]);

  // ---- Users ---------------------------------------------------------------
  const hash = await bcrypt.hash(PASSWORD, 10);
  const userIds = {};
  for (const [name, email, role] of STAFF) {
    const { rows } = await c.query(
      `INSERT INTO users (name, email, password_hash, role, created_at) VALUES ($1,$2,$3,$4, now() - interval '${DAYS + 30} days') RETURNING id`,
      [name, email, hash, role]);
    userIds[email] = rows[0].id;
  }
  const sellers = [
    [userIds['cashier@pos.demo'], 30], [userIds['priya@pos.demo'], 25], [userIds['marco@pos.demo'], 20],
    [userIds['chloe@pos.demo'], 12], [userIds['manager@pos.demo'], 10], [userIds['admin@pos.demo'], 3],
  ];

  // ---- Tax rates -----------------------------------------------------------
  const taxByName = {};
  for (const [name, rate, def] of P.rates) {
    const { rows } = await c.query('INSERT INTO tax_rates (name, rate, is_default) VALUES ($1,$2,$3) RETURNING *', [name, rate, !!def]);
    taxByName[name] = rows[0];
  }
  const defaultTax = Object.values(taxByName).find((t) => t.is_default);
  const reducedTax = taxByName[P.reducedFor] || defaultTax;

  // ---- Categories & products ----------------------------------------------
  const products = [];
  let n = 0;
  for (const [i, [catName, color, icon, reduced, items]] of SHOP.catalog.entries()) {
    const { rows: [cat] } = await c.query('INSERT INTO categories (name, color, icon, sort_order) VALUES ($1,$2,$3,$4) RETURNING id',
      [catName, color, icon, i]);
    const prefix = catName.replace(/[^A-Z]/gi, '').slice(0, 3).toUpperCase();
    for (const [name, base, unit] of items) {
      n++;
      const tax = reduced ? reducedTax : defaultTax;
      const p = {
        sku: `${prefix}-${String(n).padStart(4, '0')}`, barcode: TYPE === 'food' ? null : ean13(n), name, weighed: unit === 'kg', category_id: cat.id, tax_rate_id: tax.id,
        price: price(base), cost: roundMoney(price(base) * (0.45 + rand() * 0.25), P.currency), unit: unit || 'pc',
        popularity: 0.3 + rand() * (reduced ? 2.2 : 1.4) / (base > 20 ? 3 : 1), tax_rate: Number(tax.rate),
        description: `${name} – demo product`,
      };
      const { rows: [row] } = await c.query(
        `INSERT INTO products (sku, barcode, name, description, category_id, tax_rate_id, price, cost, unit, stock, sold_by_weight, track_stock, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,0,$10,$11, now() - interval '${DAYS + 20} days') RETURNING id`,
        [p.sku, p.barcode, p.name, p.description, p.category_id, p.tax_rate_id, p.price, p.cost, p.unit, p.weighed, SHOP.trackStock]);
      products.push({ ...p, id: row.id, sold: 0 });
    }
  }
  // One archived product to show the "inactive" state.
  await c.query(`UPDATE products SET active = false WHERE sku = (SELECT sku FROM products ORDER BY id DESC LIMIT 1)`);
  const sellable = products.slice(0, -1);

  // ---- Customers -----------------------------------------------------------
  const customers = [];
  for (let i = 0; i < 90; i++) {
    const first = pick(FIRST_NAMES); const last = pick(LAST_NAMES);
    const email = `${first}.${last}${i}`.toLowerCase().normalize('NFD').replace(/[^a-z0-9.]/g, '') + '@example.com';
    const phone = `${P.phone.split(' ')[0]} ${int(100, 999)} ${int(100, 999)} ${int(1000, 9999)}`;
    const { rows } = await c.query(
      `INSERT INTO customers (name, email, phone, country, notes, created_at) VALUES ($1,$2,$3,$4,$5, now() - ($6 || ' days')::interval) RETURNING id`,
      [`${first} ${last}`, email, phone, COUNTRY, i % 9 === 0 ? 'VIP – prefers paper receipts' : null, int(DAYS, DAYS + 200)]);
    customers.push({ id: rows[0].id, weight: rand() ** 2 * 10 + 0.2, points: 0 });
  }
  const custWeights = customers.map((cu) => [cu, cu.weight]);

  // ---- Sales history -------------------------------------------------------
  const prodWeights = sellable.map((p) => [p, p.popularity]);
  const sales = []; const items = []; const moves = [];
  const now = new Date();
  const todayParts = new Intl.DateTimeFormat('en-CA', { timeZone: P.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number);
  let saleId = 0;

  for (let d = DAYS - 1; d >= 0; d--) {
    const day = new Date(Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2] - d));
    const dow = day.getUTCDay();
    const growth = 1 + (DAYS - d) / DAYS * 0.35;              // business grows ~35% over the period
    const weekend = dow === 0 || dow === 6 ? 1.35 : dow === 5 ? 1.15 : 1;
    const orders = Math.round(int(...SHOP.perDay) * growth * weekend);
    let orderNo = 0;
    for (let o = 0; o < orders; o++) {
      const hour = weighted(SHOP.hours);
      const at = zonedTime(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour, int(0, 59), P.timezone);
      if (at > now) continue;

      const lineCount = weighted(SHOP.lines);
      const chosen = new Map();
      for (let l = 0; l < lineCount; l++) {
        const p = weighted(prodWeights);
        // Weighed items: a random weight such as 0.735 kg; everything else whole units.
        const add = p.weighed ? Math.round((0.2 + rand() * 1.8) * 200) / 200 : weighted([[1, 70], [2, 20], [3, 7], [4, 3]]);
        chosen.set(p.id, { p, qty: Math.round(((chosen.get(p.id)?.qty || 0) + add) * 1000) / 1000 });
      }
      const lines = [...chosen.values()].map(({ p, qty }) => ({ product_id: p.id, name: p.weighed ? `${p.name} (kg)` : p.name, sku: p.sku, qty, unit_price: p.price, discount: 0, tax_rate: p.tax_rate, p }));
      const customer = rand() < 0.38 ? weighted(custWeights) : null;
      const gross = lines.reduce((a, l) => a + l.unit_price * l.qty, 0);
      const cartDiscount = rand() < 0.07 ? roundMoney(gross * pick([0.05, 0.1, 0.15]), P.currency) : 0;
      const t = priceCart(lines, { cartDiscount, taxInclusive: P.inclusive, currency: P.currency });

      const method = weighted([['card', 52], ['cash', 26], ['mobile', 18], ['bank', 2], ['other', 2]]);
      let tendered = t.total;
      if (method === 'cash') {
        const step = P.scale >= 50 ? 100 * Math.round(P.scale / 50) : P.scale >= 10 ? 10 : 5;
        tendered = rand() < 0.3 ? t.total : Math.ceil(t.total / step) * step + (rand() < 0.2 ? step : 0);
      }
      const status = d > 0 && rand() < 0.015 ? 'refunded' : 'completed';
      saleId++;
      const invoice = `${SHOP.prefix}${String(saleId).padStart(6, '0')}`;
      const orderType = SHOP.orderTypes ? weighted([['takeaway', 55], ['dine_in', 35], ['delivery', 10]]) : null;
      const orderRef = orderType === 'dine_in' ? `Table ${int(1, 14)}` : orderType ? pick(FIRST_NAMES) : null;
      sales.push({ id: saleId, invoice_no: invoice, customer_id: customer?.id ?? null, user_id: weighted(sellers),
        subtotal: t.subtotal, discount: t.discount, tax_total: t.taxTotal, total: t.total, amount_tendered: tendered,
        change_due: roundMoney(tendered - t.total, P.currency), payment_method: method, status, currency: P.currency,
        note: status === 'refunded' ? 'Refunded: customer changed mind' : null, created_at: at.toISOString(),
        order_type: orderType, order_number: SHOP.orderTypes ? ++orderNo : null, order_ref: orderRef,
        receipt_token: crypto.randomBytes(18).toString('base64url') });
      for (const l of t.lines) {
        items.push({ sale_id: saleId, product_id: l.product_id, name: l.name, sku: l.sku, qty: l.qty, unit_price: l.unit_price,
          discount: l.discount, tax_rate: l.tax_rate, tax_amount: l.tax_amount, line_total: l.line_total });
        if (status === 'completed') {
          l.p.sold += l.qty;
          moves.push({ product_id: l.product_id, change: -l.qty, reason: 'sale', reference: invoice, user_id: sales.at(-1).user_id, created_at: at.toISOString() });
        }
      }
      if (customer && status === 'completed') customer.points += Math.floor(t.total / Math.max(1, P.scale));
    }
  }

  // Restocks: every product got deliveries so that current stock is a realistic mix (some low / out).
  for (const p of SHOP.trackStock ? sellable : []) {
    let target = weighted([[0, 3], [int(1, 11), 8], [int(12, 40), 30], [int(40, 150), 59]]);
    if (p.weighed) target = Math.round(target * 0.8 * 1000) / 1000 + 0.5; // kg on hand
    p.sold = Math.round(p.sold * 1000) / 1000;
    let toReceive = p.sold + target;
    const deliveries = Math.max(1, Math.ceil(toReceive / 120));
    for (let k = 0; k < deliveries && toReceive > 0; k++) {
      const qty = k === deliveries - 1 ? Math.round(toReceive * 1000) / 1000 : Math.ceil(toReceive / (deliveries - k));
      toReceive -= qty;
      const daysAgo = Math.round(DAYS + 5 - (k / deliveries) * DAYS);
      moves.push({ product_id: p.id, change: qty, reason: 'restock', reference: `PO-${int(10000, 99999)}`, user_id: userIds['manager@pos.demo'],
        created_at: new Date(now.getTime() - daysAgo * 86400000).toISOString() });
    }
    p.stock = target;
  }

  const bulk = async (table, cols, rows) => {
    for (let i = 0; i < rows.length; i += 2000) {
      await c.query(`INSERT INTO ${table} (${cols.join(',')}) SELECT ${cols.join(',')} FROM json_populate_recordset(null::${table}, $1)`,
        [JSON.stringify(rows.slice(i, i + 2000))]);
    }
  };
  await bulk('sales', ['id', 'invoice_no', 'customer_id', 'user_id', 'subtotal', 'discount', 'tax_total', 'total', 'amount_tendered',
    'change_due', 'payment_method', 'status', 'currency', 'note', 'created_at', 'order_type', 'order_number', 'order_ref', 'receipt_token'], sales);
  await bulk('sale_items', ['sale_id', 'product_id', 'name', 'sku', 'qty', 'unit_price', 'discount', 'tax_rate', 'tax_amount', 'line_total'], items);
  await bulk('stock_movements', ['product_id', 'change', 'reason', 'reference', 'user_id', 'created_at'], moves);
  for (const p of SHOP.trackStock ? sellable : []) await c.query('UPDATE products SET stock = $1 WHERE id = $2', [p.stock, p.id]);
  for (const cu of customers) if (cu.points) await c.query('UPDATE customers SET loyalty_points = $1 WHERE id = $2', [cu.points, cu.id]);

  await c.query(`SELECT setval('sales_id_seq', $1)`, [saleId]);
  await c.query(`SELECT setval('invoice_seq', $1)`, [saleId]);
  await c.query('COMMIT');

  console.log(`OK  ${products.length} products in ${SHOP.catalog.length} categories, ${customers.length} customers, ${STAFF.length} staff`);
  console.log(`OK  ${sales.length} sales with ${items.length} line items over ${DAYS} days`);
  console.log('\nDemo logins (password for all: Admin@123)');
  for (const [name, email, role] of STAFF.slice(0, 4)) console.log(`  ${role.padEnd(12)} ${email.padEnd(22)} ${name}`);
} catch (e) {
  await c.query('ROLLBACK');
  console.error('ERROR  Seed failed:', e);
  process.exitCode = 1;
} finally {
  c.release();
  await pool.end();
}
