/**
 * Branded HTML emails. Table-based layout with inline styles so they look right in
 * Gmail, Outlook (desktop + web), Apple Mail and phones. Colours, logo, name, address
 * and footer all come from the shop's settings, so every shop gets its own look.
 */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function money(settings) {
  try { return new Intl.NumberFormat(settings.locale || 'en-US', { style: 'currency', currency: settings.currency || 'USD' }); }
  catch { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }); }
}
function dateTime(settings, v) {
  try { return new Intl.DateTimeFormat(settings.locale || 'en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: settings.timezone || 'UTC' }).format(new Date(v)); }
  catch { return new Date(v).toISOString(); }
}

/**
 * The shared frame: brand bar, logo + name, white card, footer with address.
 * logoUrl must be an absolute http(s) URL – most email apps block data: images.
 */
export function layout(settings, { preheader = '', title, intro, body = '', button, note, logoUrl }) {
  const primary = settings.primary_color || '#4F46E5';
  const accent = settings.secondary_color || '#14B8A6';
  const name = esc(settings.company_name || 'Our shop');
  const address = [settings.address_line1, settings.city, settings.state, settings.postal_code].filter(Boolean).map(esc).join(', ');
  const initials = esc((settings.company_name || 'S').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase());

  const logo = logoUrl
    ? `<img src="${esc(logoUrl)}" width="48" height="48" alt="${name}" style="display:block;width:48px;height:48px;border-radius:12px;border:0;object-fit:contain;background:#ffffff;">`
    : `<div style="width:48px;height:48px;line-height:48px;border-radius:12px;background:${primary};color:#ffffff;font-weight:800;font-size:18px;text-align:center;">${initials}</div>`;

  const cta = button ? `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px;">
      <tr><td align="center" bgcolor="${primary}" style="border-radius:10px;">
        <a href="${esc(button.url)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">${esc(button.label)}</a>
      </td></tr>
    </table>
    <p style="margin:16px 0 0;font-size:13px;line-height:20px;color:#64748b;">If the button doesn't work, copy this link into your browser:<br>
      <a href="${esc(button.url)}" style="color:${primary};word-break:break-all;">${esc(button.url)}</a></p>` : '';

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f1f5f9">
<tr><td align="center" style="padding:32px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
    <tr><td style="padding:0 4px 18px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="padding-right:12px;">${logo}</td>
        <td style="font-family:Arial,Helvetica,sans-serif;font-size:18px;font-weight:800;color:#0f172a;">${name}
          ${settings.tagline ? `<div style="font-size:13px;font-weight:400;color:#64748b;">${esc(settings.tagline)}</div>` : ''}</td>
      </tr></table>
    </td></tr>
    <tr><td bgcolor="#ffffff" style="border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="height:6px;line-height:6px;font-size:0;background:${primary};background-image:linear-gradient(90deg,${primary},${accent});">&nbsp;</div>
      <div style="padding:32px 32px 28px;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
        <h1 style="margin:0 0 12px;font-size:24px;line-height:32px;font-weight:800;color:#0f172a;">${esc(title)}</h1>
        ${intro ? `<p style="margin:0 0 8px;font-size:16px;line-height:24px;color:#334155;">${intro}</p>` : ''}
        ${body}
        ${cta}
        ${note ? `<div style="margin-top:24px;padding:14px 16px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:13px;line-height:20px;color:#475569;">${note}</div>` : ''}
      </div>
    </td></tr>
    <tr><td style="padding:20px 8px 0;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#94a3b8;">
      ${name}${address ? ` · ${address}` : ''}${settings.phone ? `<br>${esc(settings.phone)}` : ''}${settings.email ? ` · <a href="mailto:${esc(settings.email)}" style="color:#94a3b8;">${esc(settings.email)}</a>` : ''}
      <br>This is an automated message from ${name}.
      <br><span style="color:#cbd5e1;">Sent with T&amp;S POS</span>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

const ROLE_NAMES = { super_admin: 'Owner (super admin)', admin: 'Admin', manager: 'Manager', cashier: 'Cashier' };

export function inviteEmail(settings, { name, email, role, link, invitedBy, expiresHours, logoUrl }) {
  const shop = settings.company_name || 'our shop';
  return {
    subject: `You're invited to ${shop}'s point of sale`,
    html: layout(settings, {
      logoUrl,
      preheader: `${invitedBy} added you as ${ROLE_NAMES[role] || role}. Set your password to get started.`,
      title: `Welcome to the team, ${esc(name.split(' ')[0])}!`,
      intro: `${esc(invitedBy)} has created a <b>${esc(ROLE_NAMES[role] || role)}</b> account for you on the ${esc(shop)} point of sale.`,
      body: `
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:18px 0 0;border:1px solid #e2e8f0;border-radius:12px;">
          <tr><td style="padding:14px 16px;font-size:14px;line-height:22px;color:#334155;">
            <b>Your sign-in email</b><br>${esc(email)}
          </td></tr>
        </table>
        <p style="margin:18px 0 0;font-size:15px;line-height:24px;color:#334155;">Choose your own password to activate the account. It needs at least 8 characters with an upper-case letter, a lower-case letter, a number and a symbol.</p>`,
      button: { label: 'Set my password', url: link },
      note: `This link works once and expires in ${expiresHours} hours. If you weren't expecting this, you can ignore this email.`,
    }),
    text: `${invitedBy} has created a ${ROLE_NAMES[role] || role} account for you on the ${shop} point of sale.\nSign-in email: ${email}\nSet your password: ${link}\nThe link expires in ${expiresHours} hours.`,
  };
}

export function resetEmail(settings, { name, link, expiresMinutes, requestedByAdmin, logoUrl }) {
  return {
    subject: `Reset your ${settings.company_name || 'POS'} password`,
    html: layout(settings, {
      logoUrl,
      preheader: 'Use the button inside to choose a new password.',
      title: 'Reset your password',
      intro: `Hi ${esc(name.split(' ')[0])}, ${requestedByAdmin
        ? `${esc(requestedByAdmin)} has sent you a link to reset your password.`
        : 'we received a request to reset the password for your account.'}`,
      body: `<p style="margin:12px 0 0;font-size:15px;line-height:24px;color:#334155;">Click the button below to choose a new one.</p>`,
      button: { label: 'Choose a new password', url: link },
      note: `This link works once and expires in ${expiresMinutes} minutes. If you didn't ask for this, you can safely ignore this email; your password won't change.`,
    }),
    text: `Reset your password: ${link}\nThe link expires in ${expiresMinutes} minutes. If you didn't ask for this, ignore this email.`,
  };
}

export function passwordChangedEmail(settings, { name, when, logoUrl }) {
  return {
    subject: `Your ${settings.company_name || 'POS'} password was changed`,
    html: layout(settings, {
      logoUrl,
      preheader: 'Your password was just changed.',
      title: 'Your password was changed',
      intro: `Hi ${esc(name.split(' ')[0])}, the password for your account was changed on ${esc(when)}.`,
      note: `If this wasn't you, contact your manager straight away so they can reset your password.`,
    }),
    text: `Your password was changed on ${when}. If this wasn't you, contact your manager.`,
  };
}

export function receiptEmail(settings, { sale, link, logoUrl }) {
  const fmt = money(settings);
  const rows = sale.items.map((it) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:14px;line-height:20px;color:#0f172a;">
        ${esc(it.name)}<br><span style="color:#64748b;font-size:13px;">${Number(it.qty)} × ${fmt.format(it.unit_price)}${it.discount > 0 ? ` · −${fmt.format(it.discount)}` : ''}</span>
      </td>
      <td align="right" style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:14px;color:#0f172a;white-space:nowrap;vertical-align:top;">${fmt.format(it.line_total)}</td>
    </tr>`).join('');
  const line = (label, value, strong) => `
    <tr><td style="padding:4px 0;font-size:${strong ? 18 : 14}px;${strong ? 'font-weight:800;' : 'color:#475569;'}">${label}</td>
        <td align="right" style="padding:4px 0;font-size:${strong ? 18 : 14}px;${strong ? 'font-weight:800;' : 'color:#475569;'}white-space:nowrap;">${value}</td></tr>`;
  const methods = { cash: 'Cash', card: 'Card', mobile: 'Mobile wallet', bank: 'Bank transfer', other: 'Other' };

  return {
    subject: `Your receipt from ${settings.company_name} · ${sale.invoice_no}`,
    html: layout(settings, {
      logoUrl,
      preheader: `Total ${fmt.format(sale.total)} · ${dateTime(settings, sale.created_at)}`,
      title: sale.status === 'refunded' ? 'Refund receipt' : 'Thanks for your purchase!',
      intro: `${esc(sale.invoice_no)} · ${esc(dateTime(settings, sale.created_at))}${sale.order_number ? ` · Order <b>#${sale.order_number}</b>` : ''}`,
      body: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:16px;">${rows}</table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;">
          ${line('Subtotal', fmt.format(sale.subtotal))}
          ${sale.discount > 0 ? line('Discount', `−${fmt.format(sale.discount)}`) : ''}
          ${line(settings.tax_inclusive ? 'Includes tax' : 'Tax', fmt.format(sale.tax_total))}
          ${line('Total', fmt.format(sale.total), true)}
          ${line(`Paid by ${methods[sale.payment_method] || sale.payment_method}`, fmt.format(sale.amount_tendered))}
          ${sale.change_due > 0 ? line('Change', fmt.format(sale.change_due)) : ''}
        </table>
        ${settings.tax_id ? `<p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">${esc(settings.tax_id_label)}: ${esc(settings.tax_id)}</p>` : ''}`,
      button: link ? { label: 'View or print receipt', url: link } : undefined,
      note: settings.receipt_footer ? esc(settings.receipt_footer).replace(/\n/g, '<br>') : undefined,
    }),
    text: `Receipt ${sale.invoice_no} from ${settings.company_name}\nTotal: ${fmt.format(sale.total)}\n${link ? `View: ${link}` : ''}`,
  };
}

export function receiptSms(settings, { sale, link }) {
  const fmt = money(settings);
  return `${settings.company_name}: thanks for your purchase! ${sale.invoice_no}${sale.order_number ? ` (order #${sale.order_number})` : ''}, total ${fmt.format(sale.total)}. Receipt: ${link}`;
}

export function testEmail(settings, { logoUrl, name }) {
  return {
    subject: `Test email from ${settings.company_name}`,
    html: layout(settings, {
      logoUrl,
      preheader: 'Your email settings work.',
      title: 'Email is working',
      intro: `Hi ${esc(name.split(' ')[0])}, this test confirms that ${esc(settings.company_name)} can send invites, password resets and receipts.`,
    }),
    text: 'Email is working.',
  };
}
