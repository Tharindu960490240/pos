import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { badRequest, buildUpdate, notFound, pick } from '../utils/http.js';
import { emailConfigured, sendEmail, smsProvider, sendSms } from '../services/messaging.js';
import { getSettings, logoUrl } from '../services/accounts.js';
import { testEmail } from '../services/emailTemplates.js';

const r = Router();

const EDITABLE = [
  'company_name', 'legal_name', 'tagline', 'logo', 'primary_color', 'secondary_color', 'theme_mode',
  'email', 'phone', 'website', 'address_line1', 'address_line2', 'city', 'state', 'postal_code', 'country',
  'tax_id_label', 'tax_id', 'currency', 'locale', 'timezone', 'tax_inclusive',
  'receipt_header', 'receipt_footer', 'receipt_show_logo', 'invoice_prefix', 'low_stock_threshold',
  'business_type', 'order_types', 'kitchen_ticket', 'receipt_paper', 'auto_print', 'receipt_barcode', 'ask_receipt',
];
export const BUSINESS_TYPES = ['grocery', 'retail', 'food', 'cafe', 'bakery', 'pharmacy', 'hardware', 'fashion', 'electronics', 'services', 'other'];

// The logo as a real image file – used in emails (email apps block data: URLs).
r.get('/logo', async (_req, res) => {
  const { rows } = await query('SELECT logo FROM settings WHERE id = 1');
  const m = /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(rows[0]?.logo || '');
  if (!m) throw notFound('No logo');
  res.set('Content-Type', m[1]).set('Cache-Control', 'public, max-age=86400').set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.send(Buffer.from(m[2], 'base64'));
});

// Public branding – used by the login screen before anyone signs in.
r.get('/public', async (_req, res) => {
  const { rows } = await query(
    `SELECT company_name, tagline, logo, primary_color, secondary_color, theme_mode,
            currency, locale, timezone, country FROM settings WHERE id = 1`,
  );
  res.set('Cache-Control', 'no-store');
  res.json(rows[0] || {});
});

r.get('/', requireAuth, async (_req, res) => {
  const { rows } = await query('SELECT * FROM settings WHERE id = 1');
  res.json(rows[0]);
});

// Only the super admin can re-brand the system.
r.put('/', requireAuth, requireRole('super_admin'), async (req, res) => {
  const fields = pick(req.body, EDITABLE);
  if (!Object.keys(fields).length) throw badRequest('Nothing to update');

  if ('company_name' in fields && !String(fields.company_name || '').trim()) throw badRequest('Company name is required');
  if ('logo' in fields && fields.logo) {
    if (!/^data:image\/(png|jpe?g|webp|svg\+xml|gif);base64,/.test(fields.logo)) throw badRequest('Logo must be an image');
    if (fields.logo.length > 1_500_000) throw badRequest('Logo is too large (max ~1MB)');
  }
  if ('currency' in fields) {
    // Intl accepts any well-formed 3-letter code, so check against the real ISO 4217 list.
    if (!Intl.supportedValuesOf('currency').includes(String(fields.currency).toUpperCase())) throw badRequest('Unknown currency code');
    fields.currency = String(fields.currency).toUpperCase();
  }
  if ('locale' in fields) {
    try { new Intl.NumberFormat(fields.locale); } catch { throw badRequest('Unknown locale'); }
  }
  if ('timezone' in fields) {
    try { new Intl.DateTimeFormat('en', { timeZone: fields.timezone }); } catch { throw badRequest('Unknown time zone'); }
  }
  if ('business_type' in fields && !BUSINESS_TYPES.includes(fields.business_type)) throw badRequest('Unknown shop type');
  if ('receipt_paper' in fields && !['58mm', '80mm', 'A4'].includes(fields.receipt_paper)) throw badRequest('Paper must be 58mm, 80mm or A4');
  for (const c of ['primary_color', 'secondary_color']) {
    if (c in fields && !/^#[0-9a-fA-F]{6}$/.test(fields[c])) throw badRequest(`${c} must be a hex colour like #4F46E5`);
  }

  const { sql, values } = buildUpdate(fields);
  const { rows } = await query(`UPDATE settings SET ${sql}, updated_at = now() WHERE id = 1 RETURNING *`, values);
  res.json(rows[0]);
});

// ---- Email & SMS: status, test, and the log of sent messages (admins) -----------------
r.get('/messaging', requireAuth, requireRole('admin'), async (_req, res) => {
  const { rows } = await query(
    `SELECT id, channel, recipient, subject, kind, status, error, created_at FROM message_log ORDER BY created_at DESC LIMIT 100`);
  res.json({
    email: { configured: emailConfigured(), from: process.env.MAIL_FROM || null },
    sms: { configured: !!smsProvider(), provider: smsProvider() },
    log: rows,
  });
});

r.get('/messaging/:id/preview', requireAuth, requireRole('admin'), async (req, res) => {
  const { rows } = await query('SELECT channel, body FROM message_log WHERE id = $1', [req.params.id]);
  if (!rows[0]) throw notFound('Message not found');
  res.json(rows[0]);
});

r.post('/messaging/test', requireAuth, requireRole('admin'), async (req, res) => {
  const settings = await getSettings();
  const { rows: [me] } = await query('SELECT name, email FROM users WHERE id = $1', [req.user.id]);
  if (req.body?.channel === 'sms') {
    if (!req.body.to) throw badRequest('Enter a phone number');
    const msg = await sendSms({ to: req.body.to, message: `${settings.company_name}: SMS is working.`, kind: 'test', userId: req.user.id });
    return res.json(msg);
  }
  const mail = testEmail(settings, { logoUrl: logoUrl(req, settings), name: me.name });
  res.json(await sendEmail({ to: req.body?.to || me.email, ...mail, kind: 'test', userId: req.user.id, fromName: settings.company_name }));
});

export default r;
