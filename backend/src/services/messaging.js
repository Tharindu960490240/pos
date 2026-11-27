/**
 * Email + SMS delivery with a log of everything sent.
 *
 * EMAIL – any SMTP server (Gmail/Google Workspace, Microsoft 365, SendGrid, Mailgun, Amazon SES,
 *         Brevo, Resend SMTP, your host's mail server…):
 *   SMTP_HOST, SMTP_PORT (587|465), SMTP_USER, SMTP_PASS, MAIL_FROM ("Shop name <no-reply@shop.com>")
 *
 * SMS – pick one:
 *   Twilio:   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (number or sender ID)
 *   Any other provider (local gateways such as Notify.lk, Dialog, MSG91, Africa's Talking, ClickSend…):
 *             SMS_WEBHOOK_URL  – we POST JSON { to, message, from } to it
 *             SMS_WEBHOOK_TOKEN (optional, sent as "Authorization: Bearer …")
 *             SMS_FROM (optional sender ID)
 *
 * When a provider is not configured nothing is sent, but the message is stored with status
 * "preview" so admins can open it from Company & Branding → Email & SMS. Handy for demos.
 */
import nodemailer from 'nodemailer';
import { query } from '../db.js';
import { toE164 } from '../utils/phone.js';

let transport;
export const emailConfigured = () => !!(process.env.SMTP_HOST && process.env.MAIL_FROM);
export const smsProvider = () =>
  process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM ? 'twilio'
    : process.env.SMS_WEBHOOK_URL ? 'webhook' : null;

function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 587);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transport;
}

async function log(entry) {
  const { rows } = await query(
    `INSERT INTO message_log (channel, recipient, subject, kind, status, error, body, user_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id, status, error`,
    [entry.channel, entry.to, entry.subject || null, entry.kind, entry.status, entry.error || null, entry.body || null, entry.userId || null]);
  return rows[0];
}

/** Send an email. Returns { id, status: 'sent'|'failed'|'preview', error? } – never throws. */
export async function sendEmail({ to, subject, html, text, kind, userId, replyTo, fromName }) {
  if (!emailConfigured()) return log({ channel: 'email', to, subject, kind, status: 'preview', body: html, userId });
  try {
    // Show the shop's name as the sender while keeping the verified address from MAIL_FROM.
    const addr = process.env.MAIL_FROM.match(/<([^>]+)>/)?.[1] || process.env.MAIL_FROM;
    const from = fromName ? `"${fromName.replace(/"/g, '')}" <${addr}>` : process.env.MAIL_FROM;
    await getTransport().sendMail({ from, to, subject, html, text, replyTo });
    return log({ channel: 'email', to, subject, kind, status: 'sent', body: html, userId });
  } catch (e) {
    console.error('[email]', e.message);
    return log({ channel: 'email', to, subject, kind, status: 'failed', error: e.message, body: html, userId });
  }
}

/** Send an SMS. Returns { id, status, error?, to } – never throws.
 *  Numbers typed the local way (0415 909 858) are converted to +61415909858 using the shop's country. */
export async function sendSms({ to, message, kind, userId }) {
  const { rows: [shop] } = await query('SELECT country FROM settings WHERE id = 1');
  const phone = toE164(to, shop?.country || 'US');
  const result = await sendSmsTo(phone, { message, kind, userId });
  return { ...result, to: phone };
}

async function sendSmsTo(phone, { message, kind, userId }) {
  const provider = smsProvider();
  if (!provider) return log({ channel: 'sms', to: phone, kind, status: 'preview', body: message, userId });
  try {
    if (provider === 'twilio') {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ To: phone, From: process.env.TWILIO_FROM, Body: message }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || `Twilio error ${res.status}`);
    } else {
      const res = await fetch(process.env.SMS_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json',
          ...(process.env.SMS_WEBHOOK_TOKEN ? { Authorization: `Bearer ${process.env.SMS_WEBHOOK_TOKEN}` } : {}) },
        body: JSON.stringify({ to: phone, message, from: process.env.SMS_FROM || undefined }),
      });
      if (!res.ok) throw new Error(`SMS gateway error ${res.status}`);
    }
    return log({ channel: 'sms', to: phone, kind, status: 'sent', body: message, userId });
  } catch (e) {
    console.error('[sms]', e.message);
    return log({ channel: 'sms', to: phone, kind, status: 'failed', error: e.message, body: message, userId });
  }
}
