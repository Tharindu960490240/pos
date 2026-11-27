import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Autocomplete, Avatar, Box, Button, Card, CardActionArea, CardContent, Chip, Divider, FormControlLabel, Grid, IconButton, InputAdornment, List, ListItem,
  ListItemText, MenuItem, Radio, Stack, Switch, Tab, Tabs, TextField, Tooltip, Typography,
} from '@mui/material';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import { useLoading } from '../components/ui/LoadingSpinner';
import CloudUploadRounded from '@mui/icons-material/CloudUploadRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import SaveRounded from '@mui/icons-material/SaveRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import AutoFixHighRounded from '@mui/icons-material/AutoFixHighRounded';
import { api } from '../api/client';
import { SettingsPreviewProvider, useSettings } from '../context/SettingsContext';
import { PageHeader, useConfirm } from '../components/common';
import { Receipt } from '../components/Receipt';
import MessagingSettings from '../components/MessagingSettings';
import { SHOP_TYPES, shopType } from '../const/shopTypes';
import { COUNTRIES, CURRENCIES, LOCALES, TIMEZONES, countryByCode } from '../utils/countries';

const PALETTES = [
  ['#4F46E5', '#14B8A6'], ['#0F766E', '#F59E0B'], ['#DC2626', '#1F2937'], ['#7C3AED', '#EC4899'], ['#0369A1', '#22C55E'],
  ['#111827', '#F97316'], ['#065F46', '#84CC16'], ['#9D174D', '#F59E0B'], ['#1D4ED8', '#06B6D4'], ['#B45309', '#0F172A'],
];

/** Read an image file, downscale it to max 512px and return a data URL (keeps the DB small). */
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      // SVGs are turned into PNG too, because email apps (Gmail, Outlook) don't show SVG logos.
      const img = new Image();
      img.onerror = () => (file.type === 'image/svg+xml' ? resolve(reader.result) : reject(new Error('bad image')));
      img.onload = () => {
        const w = img.width || 512; const h = img.height || 512;
        const scale = file.type === 'image/svg+xml' ? 512 / Math.max(w, h) : Math.min(1, 512 / Math.max(w, h));
        const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * scale), height: Math.round(h * scale) });
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function ColorField({ label, value, onChange }) {
  return (
    <TextField fullWidth label={label} value={value} onChange={(e) => onChange(e.target.value)}
      slotProps={{ input: { startAdornment: (
        <InputAdornment position="start">
          <Box component="input" type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value.toUpperCase())}
            sx={{ width: 28, height: 28, p: 0, border: 0, borderRadius: 1, cursor: 'pointer', bgcolor: 'transparent' }} />
        </InputAdornment>) } }} />
  );
}

function TaxRates() {
  const { enqueueSnackbar } = useSnackbar();
  const [confirm, confirmDialog] = useConfirm();
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState({ name: '', rate: '' });
  const load = () => api.get('/tax-rates').then(setRows);
  useEffect(() => { load(); }, []);
  const run = async (fn, msg) => { try { await fn(); if (msg) enqueueSnackbar(msg, { variant: 'success' }); load(); } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); } };

  return (
    <Stack spacing={2}>
      <Alert severity="info">Each product uses one tax rate. The default rate is applied to new products. Rates are percentages.</Alert>
      <List disablePadding sx={{ border: 1, borderColor: 'divider', borderRadius: 3 }}>
        {rows.map((t, i) => (
          <ListItem key={t.id} divider={i < rows.length - 1}
            secondaryAction={<Tooltip title="Delete"><IconButton edge="end" onClick={async () => {
              if (await confirm({ title: `Delete ${t.name}?`, message: 'Products using it will become untaxed.' })) run(() => api.del(`/tax-rates/${t.id}`), 'Deleted');
            }}><DeleteOutlineRounded /></IconButton></Tooltip>}>
            <Tooltip title="Make default"><Radio checked={t.is_default} onChange={() => run(() => api.put(`/tax-rates/${t.id}`, { is_default: true }), 'Default tax updated')} /></Tooltip>
            <TextField variant="standard" defaultValue={t.name} sx={{ flex: 1, mr: 2 }} onBlur={(e) => e.target.value !== t.name && run(() => api.put(`/tax-rates/${t.id}`, { name: e.target.value }))} />
            <TextField variant="standard" type="number" defaultValue={t.rate} sx={{ width: 100, mr: 6 }}
              slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
              onBlur={(e) => Number(e.target.value) !== t.rate && run(() => api.put(`/tax-rates/${t.id}`, { rate: Number(e.target.value) }), 'Rate updated')} />
          </ListItem>
        ))}
      </List>
      <Stack direction="row" spacing={1}>
        <TextField label="New tax name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} sx={{ flex: 1 }} placeholder="e.g. VAT Reduced" />
        <TextField label="Rate %" type="number" value={draft.rate} onChange={(e) => setDraft({ ...draft, rate: e.target.value })} sx={{ width: 120 }} />
        <Button variant="outlined" startIcon={<AddRounded />} disabled={!draft.name || draft.rate === ''}
          onClick={() => run(() => api.post('/tax-rates', { name: draft.name, rate: Number(draft.rate), is_default: !rows.length }), 'Tax rate added').then(() => setDraft({ name: '', rate: '' }))}>Add</Button>
      </Stack>
      {confirmDialog}
    </Stack>
  );
}

export default function Settings() {
  const { settings, save } = useSettings();
  const { enqueueSnackbar } = useSnackbar();
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') || 'brand');
  const [busyCats, setBusyCats] = useState(false);
  const [f, setF] = useState(settings);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);
  const loading = useLoading();
  useEffect(() => { setF(settings); }, [settings]);

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));
  const dirty = useMemo(() => Object.keys(f).some((k) => f[k] !== settings[k]), [f, settings]);

  const onLogo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return enqueueSnackbar('Please choose an image file', { variant: 'warning' });
    if (file.size > 5_000_000) return enqueueSnackbar('Image must be under 5MB', { variant: 'warning' });
    try { setF((p) => ({ ...p, logo: null })); const url = await fileToDataUrl(file); setF((p) => ({ ...p, logo: url })); }
    catch { enqueueSnackbar('Could not read that image', { variant: 'error' }); }
  };

  const applyCountry = (code) => {
    const c = countryByCode(code);
    if (!c) return setF((p) => ({ ...p, country: code }));
    setF((p) => ({ ...p, country: c.code, currency: c.currency, locale: c.locale, timezone: c.timezone, tax_id_label: c.taxIdLabel, tax_inclusive: c.taxInclusive }));
    enqueueSnackbar(`Applied ${c.name} defaults: ${c.currency}, ${c.locale}, ${c.timezone}. Typical ${c.taxName} rate is ${c.taxRate}% – set it on the Taxes tab.`, { variant: 'info', autoHideDuration: 6000 });
  };

  const submit = async () => {
    setSaving(true);
    try {
      const patch = Object.fromEntries(Object.entries(f).filter(([k, v]) => v !== settings[k] && !['id', 'updated_at'].includes(k)));
      await loading.run(save(patch), 'Saving settings');
      enqueueSnackbar('Settings saved — your POS has been updated', { variant: 'success' });
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
    finally { setSaving(false); }
  };

  const sample = useMemo(() => ({
    invoice_no: `${f.invoice_prefix || ''}000123`, created_at: new Date().toISOString(), cashier_name: 'Taylor', customer_name: null, status: 'completed',
    items: [{ id: 1, name: 'Flat White Coffee', qty: 2, unit_price: 4.5, discount: 0, line_total: 9 }, { id: 2, name: 'Butter Croissant', qty: 1, unit_price: 3.2, discount: 0, line_total: 3.2 }],
    subtotal: 12.2, discount: 0, tax_total: 1.11, total: 12.2, payment_method: 'cash', amount_tendered: 20, change_due: 7.8,
  }), [f.invoice_prefix]);

  const preview = new Intl.NumberFormat((() => { try { return new Intl.NumberFormat(f.locale) && f.locale; } catch { return 'en-US'; } })(),
    { style: 'currency', currency: CURRENCIES.some((c) => c.code === f.currency) ? f.currency : 'USD' });
  let datePreview = '';
  try { datePreview = new Intl.DateTimeFormat(f.locale, { dateStyle: 'full', timeStyle: 'short', timeZone: f.timezone }).format(new Date()); } catch { datePreview = 'Invalid locale/time zone'; }

  return (
    <>
      <PageHeader title="Company & branding" subtitle="Make this POS your own — changes apply to every screen and receipt"
        actions={<>
          <Button disabled={!dirty || saving} onClick={() => setF(settings)}>Discard</Button>
          <Button variant="contained" startIcon={<SaveRounded />} disabled={!dirty || saving} onClick={submit}>{saving ? 'Saving…' : 'Save changes'}</Button>
        </>} />

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
              <Tab value="brand" label="Branding" /><Tab value="type" label="Shop type" /><Tab value="business" label="Business details" />
              <Tab value="region" label="Region & currency" /><Tab value="taxes" label="Taxes" /><Tab value="receipts" label="Receipts & printing" />
              <Tab value="messaging" label="Email & SMS" />
            </Tabs>
            <CardContent sx={{ p: 3 }}>
              {tab === 'brand' && (
                <Grid container spacing={2.5}>
                  <Grid size={12}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>Logo</Typography>
                    <Stack direction="row" spacing={2.5} sx={{ alignItems: 'center' }}>
                      <Box sx={{ width: 112, height: 112, borderRadius: 3, border: 2, borderStyle: 'dashed', borderColor: 'divider', display: 'grid', placeItems: 'center', overflow: 'hidden', bgcolor: 'action.hover' }}>
                        {f.logo ? <Box component="img" src={f.logo} sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /> : <Typography variant="caption" color="text.secondary">No logo</Typography>}
                      </Box>
                      <Stack spacing={1}>
                        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif" hidden onChange={onLogo} />
                        <Button variant="outlined" startIcon={<CloudUploadRounded />} onClick={() => fileRef.current?.click()}>Upload logo</Button>
                        {f.logo && <Button color="error" startIcon={<DeleteOutlineRounded />} onClick={() => setF({ ...f, logo: null })}>Remove</Button>}
                        <Typography variant="caption" color="text.secondary">PNG, JPG, WebP or SVG. Square works best. Resized to 512px.</Typography>
                      </Stack>
                    </Stack>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Company / shop name" value={f.company_name || ''} onChange={set('company_name')} required /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Tagline" value={f.tagline || ''} onChange={set('tagline')} placeholder="Shown on the login screen" /></Grid>
                  <Grid size={12}><Divider /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><ColorField label="Primary colour" value={f.primary_color} onChange={set('primary_color')} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><ColorField label="Accent colour" value={f.secondary_color} onChange={set('secondary_color')} /></Grid>
                  <Grid size={12}>
                    <Typography variant="caption" color="text.secondary">Quick palettes</Typography>
                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                      {PALETTES.map(([a, b]) => (
                        <Box key={a + b} onClick={() => setF({ ...f, primary_color: a, secondary_color: b })}
                          sx={{ width: 44, height: 44, borderRadius: 2, cursor: 'pointer', background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)`,
                            outline: f.primary_color === a && f.secondary_color === b ? '3px solid' : 'none', outlineColor: 'text.primary', outlineOffset: 2 }} />
                      ))}
                    </Stack>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField select fullWidth label="Default theme" value={f.theme_mode} onChange={set('theme_mode')} helperText="Each user can still switch light/dark for themselves">
                      <MenuItem value="light">Light</MenuItem><MenuItem value="dark">Dark</MenuItem>
                    </TextField>
                  </Grid>
                </Grid>
              )}

              {tab === 'business' && (
                <Grid container spacing={2.5}>
                  <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Registered / legal name" value={f.legal_name || ''} onChange={set('legal_name')} /></Grid>
                  <Grid size={{ xs: 12, sm: 3 }}><TextField fullWidth label="Tax ID label" value={f.tax_id_label || ''} onChange={set('tax_id_label')} helperText="ABN, VAT No, GSTIN, EIN…" /></Grid>
                  <Grid size={{ xs: 12, sm: 3 }}><TextField fullWidth label="Tax ID number" value={f.tax_id || ''} onChange={set('tax_id')} /></Grid>
                  <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth label="Email" value={f.email || ''} onChange={set('email')} /></Grid>
                  <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth label="Phone" value={f.phone || ''} onChange={set('phone')} /></Grid>
                  <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth label="Website" value={f.website || ''} onChange={set('website')} /></Grid>
                  <Grid size={12}><TextField fullWidth label="Address line 1" value={f.address_line1 || ''} onChange={set('address_line1')} /></Grid>
                  <Grid size={12}><TextField fullWidth label="Address line 2" value={f.address_line2 || ''} onChange={set('address_line2')} /></Grid>
                  <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth label="City" value={f.city || ''} onChange={set('city')} /></Grid>
                  <Grid size={{ xs: 6, sm: 4 }}><TextField fullWidth label="State / province / region" value={f.state || ''} onChange={set('state')} /></Grid>
                  <Grid size={{ xs: 6, sm: 4 }}><TextField fullWidth label="Postal code" value={f.postal_code || ''} onChange={set('postal_code')} /></Grid>
                </Grid>
              )}

              {tab === 'region' && (
                <Grid container spacing={2.5}>
                  <Grid size={12}>
                    <Autocomplete options={COUNTRIES} value={countryByCode(f.country) || null} getOptionLabel={(c) => `${c.name} (${c.code})`}
                      onChange={(_, c) => c && applyCountry(c.code)} isOptionEqualToValue={(a, b) => a.code === b.code}
                      renderInput={(p) => <TextField {...p} label="Country" helperText="Picking a country fills in currency, language format, time zone and tax label" />} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Autocomplete options={CURRENCIES} value={CURRENCIES.find((c) => c.code === f.currency) || null}
                      getOptionLabel={(c) => `${c.code} — ${c.name}`} isOptionEqualToValue={(a, b) => a.code === b.code}
                      onChange={(_, c) => c && setF({ ...f, currency: c.code })} renderInput={(p) => <TextField {...p} label="Currency" />} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Autocomplete freeSolo options={LOCALES} value={f.locale} onInputChange={(_, v) => setF((p) => ({ ...p, locale: v }))}
                      renderInput={(p) => <TextField {...p} label="Number & date format (locale)" helperText="e.g. en-AU, fr-FR, ar-SA, hi-IN" />} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Autocomplete options={TIMEZONES} value={f.timezone} onChange={(_, v) => v && setF({ ...f, timezone: v })}
                      renderInput={(p) => <TextField {...p} label="Time zone" helperText="Used for reports and receipts" />} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel sx={{ mt: 1 }} control={<Switch checked={!!f.tax_inclusive} onChange={set('tax_inclusive')} />}
                      label={<Box><Typography>Prices include tax</Typography><Typography variant="caption" color="text.secondary">On for VAT/GST countries (EU, UK, AU, NZ, IN…). Off for US/CA-style sales tax added at checkout.</Typography></Box>} />
                  </Grid>
                  <Grid size={12}>
                    <Alert icon={<AutoFixHighRounded />} severity="success">
                      Preview: <b>{preview.format(1234567.891)}</b> · {datePreview}
                    </Alert>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth type="number" label="Low stock alert at" value={f.low_stock_threshold} onChange={set('low_stock_threshold')} helperText="Units remaining" /></Grid>
                </Grid>
              )}

              {tab === 'taxes' && <TaxRates />}

              {tab === 'messaging' && <MessagingSettings />}

              {tab === 'type' && (
                <Stack spacing={2.5}>
                  <Typography color="text.secondary">Pick what fits your business. It switches on the right till features; you can still change each one below and on the Receipts tab.</Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: '1fr 1fr 1fr' }, gap: 1.5 }}>
                    {SHOP_TYPES.map((t) => {
                      const on = f.business_type === t.value;
                      return (
                        <CardActionArea key={t.value} onClick={() => setF((p) => ({ ...p, business_type: t.value, ...t.settings }))}
                          sx={{ p: 2, borderRadius: 3, border: 2, borderColor: on ? 'primary.main' : 'divider', bgcolor: on ? 'action.selected' : 'transparent', height: '100%', display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-start', gap: 1.5 }}>
                          <Avatar variant="rounded" sx={{ bgcolor: on ? 'primary.main' : 'action.selected', color: on ? 'primary.contrastText' : 'text.primary', width: 44, height: 44, borderRadius: 2.5 }}><t.icon /></Avatar>
                          <Box><Typography sx={{ fontWeight: 700 }}>{t.label}</Typography><Typography variant="body2" color="text.secondary">{t.text}</Typography></Box>
                        </CardActionArea>
                      );
                    })}
                  </Box>
                  <Divider />
                  <Typography variant="subtitle2">Till features</Typography>
                  <FormControlLabel control={<Switch checked={!!f.order_types} onChange={set('order_types')} />}
                    label={<Box><Typography>Order numbers & order type</Typography><Typography variant="caption" color="text.secondary">Takeaway / dine-in / delivery, table or name, and a big order number (restarts at 1 every day).</Typography></Box>} />
                  <FormControlLabel control={<Switch checked={!!f.kitchen_ticket} onChange={set('kitchen_ticket')} />}
                    label={<Box><Typography>Kitchen tickets</Typography><Typography variant="caption" color="text.secondary">Print a ticket without prices for the kitchen or bar after each order.</Typography></Box>} />
                  <Alert severity="info" action={
                    <Button color="inherit" size="small" disabled={busyCats || !shopType(f.business_type).categories.length} onClick={async () => {
                      setBusyCats(true);
                      try {
                        const existing = new Set((await api.get('/categories')).map((c) => c.name.toLowerCase()));
                        const todo = shopType(f.business_type).categories.filter(([n]) => !existing.has(n.toLowerCase()));
                        await loading.run(Promise.all(todo.map(([name, icon, color], i) => api.post('/categories', { name, icon, color, sort_order: 100 + i }))), 'Adding categories');
                        enqueueSnackbar(todo.length ? `Added ${todo.length} categories` : 'You already have these categories', { variant: 'success' });
                      } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
                      setBusyCats(false);
                    }}>Add them</Button>}>
                    Starter categories for this shop type: {shopType(f.business_type).categories.map(([n]) => n).join(', ') || 'none'}.
                  </Alert>
                  <Typography variant="body2" color="text.secondary">Weighed items (kg, L, m): turn on "Sold by weight" on any product. The till then asks for the weight.</Typography>
                </Stack>
              )}

              {tab === 'receipts' && (
                <Grid container spacing={2.5}>
                  <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Invoice number prefix" value={f.invoice_prefix || ''} onChange={set('invoice_prefix')} helperText="Applies to new sales, e.g. INV-, SHOP1-" /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField select fullWidth label="Receipt paper" value={f.receipt_paper || '80mm'} onChange={set('receipt_paper')} helperText="Match your printer. A4 suits tax invoices from a normal printer.">
                      <MenuItem value="80mm">80 mm thermal roll (most receipt printers)</MenuItem>
                      <MenuItem value="58mm">58 mm thermal roll (small / mobile printers)</MenuItem>
                      <MenuItem value="A4">A4 / Letter page (office printer, PDF)</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid size={12}>
                    <Stack>
                      <FormControlLabel control={<Switch checked={!!f.ask_receipt} onChange={set('ask_receipt')} />} label="After each sale, show the receipt with Print / Email / SMS buttons" />
                      <FormControlLabel control={<Switch checked={!!f.auto_print} onChange={set('auto_print')} />} label="Print automatically after each sale" />
                      <FormControlLabel control={<Switch checked={!!f.receipt_show_logo} onChange={set('receipt_show_logo')} />} label="Print logo on receipts" />
                      <FormControlLabel control={<Switch checked={f.receipt_barcode !== false} onChange={set('receipt_barcode')} />} label="Barcode of the invoice number (scan it in Sales to find the sale for returns)" />
                    </Stack>
                    <Alert severity="info" sx={{ mt: 1.5 }}>
                      Printing uses the browser, so any printer works: USB, network or Bluetooth thermal printers, and normal office printers.
                      In the print window pick your receipt printer, set margins to <b>None</b> and turn off headers and footers.
                      For printing with no dialog, start Chrome with <code>--kiosk-printing</code> on the till computer.
                    </Alert>
                  </Grid>
                  <Grid size={12}><TextField fullWidth multiline minRows={2} label="Receipt header" value={f.receipt_header || ''} onChange={set('receipt_header')} placeholder="Opening hours, promo, Wi-Fi password…" /></Grid>
                  <Grid size={12}><TextField fullWidth multiline minRows={3} label="Receipt footer" value={f.receipt_footer || ''} onChange={set('receipt_footer')} placeholder="Return policy, thank-you note…" /></Grid>
                </Grid>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
            <Card>
              <Box sx={{ p: 3, color: '#fff', background: `linear-gradient(135deg, ${f.primary_color}, ${f.secondary_color})` }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  {f.logo ? <Box component="img" src={f.logo} sx={{ width: 56, height: 56, objectFit: 'contain', bgcolor: '#fff', borderRadius: 2, p: 0.5 }} />
                    : <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(255,255,255,.2)', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 22 }}>{(f.company_name || '?')[0]}</Box>}
                  <Box><Typography variant="h6" sx={{ fontWeight: 800 }}>{f.company_name || 'Your company'}</Typography><Typography variant="body2" sx={{ opacity: 0.85 }}>{f.tagline}</Typography></Box>
                </Stack>
              </Box>
              <CardContent>
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                  <Button variant="contained" size="small" sx={{ bgcolor: f.primary_color }}>Primary</Button>
                  <Button variant="contained" size="small" sx={{ bgcolor: f.secondary_color }}>Accent</Button>
                  <Chip label={f.currency} size="small" /><Chip label={f.locale} size="small" /><Chip label={f.tax_inclusive ? 'Tax inclusive' : 'Tax exclusive'} size="small" />
                </Stack>
              </CardContent>
            </Card>
            <Card sx={{ bgcolor: 'action.hover', p: 2 }}>
              <Typography variant="overline" color="text.secondary">Receipt preview</Typography>
              <Box sx={{ mt: 1, boxShadow: 3, borderRadius: 2, '& #receipt': { maxWidth: 'none' } }}>
                <ReceiptPreview f={f} sale={sample} />
              </Box>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </>
  );
}

// Render the real Receipt component with the unsaved settings.
function ReceiptPreview({ f, sale }) {
  return <SettingsPreviewProvider settings={f}><Box sx={{ '& #receipt': { m: 0 } }}><Receipt sale={sale} /></Box></SettingsPreviewProvider>;
}
