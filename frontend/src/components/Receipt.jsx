import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, Divider, IconButton, InputAdornment, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import PrintRounded from '@mui/icons-material/PrintRounded';
import EmailRounded from '@mui/icons-material/EmailRounded';
import SmsRounded from '@mui/icons-material/SmsRounded';
import RestaurantRounded from '@mui/icons-material/RestaurantRounded';
import SendRounded from '@mui/icons-material/SendRounded';
import LinkRounded from '@mui/icons-material/LinkRounded';
import JsBarcode from 'jsbarcode';
import { useFormat, useSettings } from '../context/SettingsContext';
import { METHOD_LABELS, STATUS_COLORS } from './common';
import { api } from '../api/client';
import { useSnackbar } from './ui/CustomSnackbar';
import { useLoading } from './ui/LoadingSpinner';
import { FEATURES } from '../const/product';
import { printElement } from '../utils/print';

export const ORDER_TYPE_LABELS = { dine_in: 'Dine in', takeaway: 'Takeaway', delivery: 'Delivery' };
const fmtQty = (q) => (Number.isInteger(Number(q)) ? String(Number(q)) : Number(q).toFixed(3).replace(/0+$/, ''));

export function Barcode({ value, height = 40, width = 1.6, fontSize = 12, displayValue = true }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !value) return;
    try { JsBarcode(ref.current, value, { format: 'CODE128', height, width, fontSize, margin: 0, displayValue, background: 'transparent' }); }
    catch { /* invalid characters for the format – leave empty */ }
  }, [value, height, width, fontSize, displayValue]);
  return <svg ref={ref} style={{ maxWidth: '100%' }} />;
}

/**
 * Receipt for thermal printers (58 mm / 80 mm) or A4, chosen in settings.
 * variant="kitchen" prints the order without prices for the kitchen / bar.
 */
export function Receipt({ sale, variant = 'customer', settingsOverride }) {
  const ctx = useSettings();
  const s = settingsOverride || ctx.settings;
  const fmt = useFormat();
  const paper = s.receipt_paper || '80mm';
  const kitchen = variant === 'kitchen';
  const address = [s.address_line1, s.address_line2, [s.city, s.state, s.postal_code].filter(Boolean).join(' ')].filter(Boolean);
  const Row = ({ l, r, bold }) => (
    <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, fontWeight: bold ? 800 : 400 }}>
      <span>{l}</span><span style={{ whiteSpace: 'nowrap' }}>{r}</span>
    </Stack>
  );
  const dash = <Divider sx={{ borderStyle: 'dashed', borderColor: '#999', my: 1 }} />;
  const width = { '58mm': 250, '80mm': 340, A4: 640 }[paper];

  return (
    <Box id="receipt" data-paper={paper} sx={{ width: '100%', maxWidth: width, mx: 'auto', fontFamily: '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace',
      fontSize: paper === '58mm' ? 11.5 : 12.5, color: '#111', bgcolor: '#fff', p: paper === 'A4' ? 4 : 2.5, borderRadius: 2, lineHeight: 1.5 }}>
      {kitchen ? (
        <Box sx={{ textAlign: 'center' }}>
          <Typography sx={{ fontFamily: 'inherit', fontWeight: 800, fontSize: 15 }}>KITCHEN TICKET</Typography>
          {sale.order_number && <Typography sx={{ fontFamily: 'inherit', fontWeight: 800, fontSize: 40, lineHeight: 1.1 }}>#{sale.order_number}</Typography>}
          <div>{[ORDER_TYPE_LABELS[sale.order_type], sale.order_ref].filter(Boolean).join(' · ')}</div>
          <div>{fmt.time(sale.created_at)} · {sale.invoice_no}</div>
        </Box>
      ) : (
        <Stack sx={{ alignItems: 'center', textAlign: 'center', mb: 1 }}>
          {s.receipt_show_logo && s.logo && <Box component="img" src={s.logo} alt="" sx={{ height: 56, mb: 1, objectFit: 'contain' }} />}
          <Typography sx={{ fontWeight: 800, fontSize: 16, fontFamily: 'inherit' }}>{s.company_name}</Typography>
          {s.legal_name && s.legal_name !== s.company_name && <div>{s.legal_name}</div>}
          {address.map((a) => <div key={a}>{a}</div>)}
          {s.phone && <div>{s.phone}</div>}
          {s.tax_id && <div>{s.tax_id_label}: {s.tax_id}</div>}
          {s.receipt_header && <Box sx={{ mt: 0.5, whiteSpace: 'pre-line' }}>{s.receipt_header}</Box>}
        </Stack>
      )}
      {dash}
      {!kitchen && sale.order_number && (
        <Box sx={{ textAlign: 'center', my: 1 }}>
          <div>ORDER</div>
          <Typography sx={{ fontFamily: 'inherit', fontWeight: 800, fontSize: 34, lineHeight: 1.1 }}>#{sale.order_number}</Typography>
          <div>{[ORDER_TYPE_LABELS[sale.order_type], sale.order_ref].filter(Boolean).join(' · ')}</div>
          {dash}
        </Box>
      )}
      {!kitchen && <>
        <Row l="Invoice" r={sale.invoice_no} />
        <Row l="Date" r={fmt.dateTime(sale.created_at)} />
        {sale.cashier_name && <Row l="Served by" r={sale.cashier_name} />}
        {sale.customer_name && <Row l="Customer" r={sale.customer_name} />}
        {sale.status !== 'completed' && <Box sx={{ textAlign: 'center', fontWeight: 800, my: 1, fontSize: 15 }}>*** {sale.status.toUpperCase()} ***</Box>}
        {dash}
      </>}
      {sale.items.map((it) => kitchen ? (
        <Box key={it.id} sx={{ fontSize: 15, fontWeight: 700, mb: 0.5 }}>{fmtQty(it.qty)} × {it.name}</Box>
      ) : (
        <Box key={it.id} sx={{ mb: 0.75 }}>
          <div>{it.name}</div>
          <Row l={`  ${fmtQty(it.qty)} × ${fmt.money(it.unit_price)}`} r={fmt.money(it.line_total)} />
          {it.discount > 0 && <Row l="  discount" r={`-${fmt.money(it.discount)}`} />}
        </Box>
      ))}
      {kitchen ? (sale.note && <>{dash}<Box sx={{ fontWeight: 700 }}>NOTE: {sale.note}</Box></>) : <>
        {dash}
        <Row l="Subtotal" r={fmt.money(sale.subtotal)} />
        {sale.discount > 0 && <Row l="Discount" r={`-${fmt.money(sale.discount)}`} />}
        {!s.tax_inclusive && <Row l="Tax" r={fmt.money(sale.tax_total)} />}
        <Box sx={{ fontSize: 16, my: 0.5 }}><Row bold l="TOTAL" r={fmt.money(sale.total)} /></Box>
        {s.tax_inclusive && <Row l="Includes tax" r={fmt.money(sale.tax_total)} />}
        {dash}
        <Row l={METHOD_LABELS[sale.payment_method]} r={fmt.money(sale.amount_tendered)} />
        {sale.change_due > 0 && <Row l="Change" r={fmt.money(sale.change_due)} />}
        {sale.note && <Box sx={{ mt: 1, whiteSpace: 'pre-line' }}>Note: {sale.note}</Box>}
        {s.receipt_footer && <Box sx={{ textAlign: 'center', mt: 2, whiteSpace: 'pre-line' }}>{s.receipt_footer}</Box>}
        <Box sx={{ textAlign: 'center', mt: 1.5 }}>
          {s.receipt_barcode !== false ? <Barcode value={sale.invoice_no} height={paper === '58mm' ? 34 : 42} width={paper === '58mm' ? 1.2 : 1.5} />
            : <Box sx={{ letterSpacing: 3, fontSize: 11 }}>{sale.invoice_no}</Box>}
        </Box>
      </>}
      <Box sx={{ textAlign: 'center', mt: 1.25, fontSize: 9.5, color: '#777', letterSpacing: 0.3 }}>Powered by T&amp;S POS</Box>
    </Box>
  );
}

/** Print only the receipt (or kitchen ticket) currently on screen, on one page sized to fit. */
export function printNow() {
  // let React paint the right variant first
  setTimeout(() => {
    const el = document.getElementById('receipt');
    printElement(el, { paper: el?.dataset.paper || '80mm' });
  }, 80);
}

function SendForm({ sale, channel, onDone }) {
  const { enqueueSnackbar } = useSnackbar();
  const loading = useLoading();
  const [to, setTo] = useState(channel === 'email' ? sale.customer_email || '' : sale.customer_phone || '');
  const send = async () => {
    try {
      const r = await loading.run(api.post(`/sales/${sale.id}/${channel}`, { to }), channel === 'email' ? 'Sending email' : 'Sending SMS');
      enqueueSnackbar(r.status === 'preview'
        ? `${channel === 'email' ? 'Email' : 'SMS'} isn't set up yet, so nothing was sent. An admin can open the preview under Company & branding → Email & SMS.`
        : `Receipt sent to ${r.to}`, { variant: r.status === 'preview' ? 'warning' : 'success', autoHideDuration: r.status === 'preview' ? 7000 : undefined });
      onDone();
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };
  return (
    <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
      <TextField autoFocus fullWidth size="small" value={to} onChange={(e) => setTo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()}
        type={channel === 'email' ? 'email' : 'tel'} placeholder={channel === 'email' ? 'customer@email.com' : 'e.g. 0415 909 858 or +61 415 909 858'}
        label={channel === 'email' ? 'Customer email' : 'Mobile number'}
        slotProps={{ input: { startAdornment: <InputAdornment position="start">{channel === 'email' ? <EmailRounded fontSize="small" /> : <SmsRounded fontSize="small" />}</InputAdornment> } }} />
      <Button variant="contained" onClick={send} disabled={!to.trim()} startIcon={<SendRounded />}>Send</Button>
    </Stack>
  );
}

/**
 * Receipt dialog used after a sale and from the Sales list:
 * print (receipt or kitchen ticket), email, SMS, copy online link.
 */
export function ReceiptDialog({ sale, onClose, actions, autoPrint }) {
  const { settings } = useSettings();
  const { enqueueSnackbar } = useSnackbar();
  const [variant, setVariant] = useState('customer');
  const [sendVia, setSendVia] = useState(null);
  const printedFor = useRef(null);

  useEffect(() => { setVariant('customer'); setSendVia(null); }, [sale?.id]);
  useEffect(() => {
    if (sale && autoPrint && printedFor.current !== sale.id) { printedFor.current = sale.id; printNow(); }
  }, [sale, autoPrint]);

  const link = sale?.receipt_token ? `${window.location.origin}/r/${sale.receipt_token}` : null;

  return (
    <Dialog open={!!sale} onClose={onClose} maxWidth={settings.receipt_paper === 'A4' ? 'md' : 'xs'} fullWidth slotProps={{ paper: { sx: { bgcolor: 'background.default' } } }}>
      {sale && (
        <>
          <DialogContent sx={{ p: 2 }}>
            <Stack direction="row" spacing={1} sx={{ mb: 1.5, justifyContent: 'center', alignItems: 'center', displayPrint: 'none', flexWrap: 'wrap', gap: 1 }}>
              <Chip size="small" color={STATUS_COLORS[sale.status]} label={sale.status} />
              {settings.kitchen_ticket && (
                <ToggleButtonGroup size="small" exclusive value={variant} onChange={(_, v) => v && setVariant(v)}>
                  <ToggleButton value="customer">Receipt</ToggleButton>
                  <ToggleButton value="kitchen"><RestaurantRounded fontSize="small" sx={{ mr: 0.5 }} />Kitchen</ToggleButton>
                </ToggleButtonGroup>
              )}
            </Stack>
            <Receipt sale={sale} variant={variant} />
            <Box sx={{ displayPrint: 'none', mt: 2 }}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
                <Button variant={sendVia === 'email' ? 'contained' : 'outlined'} startIcon={<EmailRounded />} onClick={() => setSendVia(sendVia === 'email' ? null : 'email')}>Email</Button>
                {FEATURES.sms ? (
                  <Button variant={sendVia === 'sms' ? 'contained' : 'outlined'} startIcon={<SmsRounded />} onClick={() => setSendVia(sendVia === 'sms' ? null : 'sms')}>SMS</Button>
                ) : (
                  <Tooltip title="SMS receipts are coming soon">
                    <span><Button variant="outlined" startIcon={<SmsRounded />} disabled>SMS</Button></span>
                  </Tooltip>
                )}
                {link && (
                  <Tooltip title="Copy the online receipt link">
                    <IconButton onClick={() => { navigator.clipboard?.writeText(link); enqueueSnackbar('Receipt link copied', { variant: 'success' }); }}
                      sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}><LinkRounded /></IconButton>
                  </Tooltip>
                )}
              </Stack>
              {sendVia && (sendVia !== 'sms' || FEATURES.sms) && <SendForm key={sendVia} sale={sale} channel={sendVia} onDone={() => setSendVia(null)} />}
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 2, displayPrint: 'none', flexWrap: 'wrap', gap: 1 }}>
            {actions}
            <Box sx={{ flex: 1 }} />
            <Button onClick={onClose}>Close</Button>
            <Button variant="contained" startIcon={<PrintRounded />} onClick={printNow}>
              Print {variant === 'kitchen' ? 'ticket' : ''}
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}

export { fmtQty };
