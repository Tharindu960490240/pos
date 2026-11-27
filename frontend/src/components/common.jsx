import { useCallback, useState } from 'react';
import {
  Avatar, Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Stack, Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import TrendingUpRounded from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRounded from '@mui/icons-material/TrendingDownRounded';
import { useSettings } from '../context/SettingsContext';
import { PRODUCT } from '../const/product';

export function BrandLogo({ size = 40, sx }) {
  const { settings } = useSettings();
  if (settings.logo) {
    return <Box component="img" src={settings.logo} alt={settings.company_name}
      sx={{ width: size, height: size, objectFit: 'contain', borderRadius: 2, flexShrink: 0, ...sx }} />;
  }
  const initials = (settings.company_name || 'POS').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <Avatar variant="rounded" sx={{ width: size, height: size, fontWeight: 800, fontSize: size * 0.4, borderRadius: 2,
      background: `linear-gradient(135deg, ${settings.primary_color}, ${settings.secondary_color})`, ...sx }}>
      {initials}
    </Avatar>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
      <Box>
        <Typography variant="h5">{title}</Typography>
        {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
      </Box>
      {actions && <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>{actions}</Stack>}
    </Stack>
  );
}

export function StatCard({ label, value, icon, color = 'primary', delta, hint }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>{label}</Typography>
            <Typography variant="h5" sx={{ mt: 0.5, fontWeight: 800 }} noWrap>{value}</Typography>
          </Box>
          <Avatar variant="rounded" sx={(t) => ({ bgcolor: alpha(t.palette[color].main, 0.12), color: `${color}.main`, borderRadius: 2.5 })}>
            {icon}
          </Avatar>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, alignItems: 'center', minHeight: 24 }}>
          {delta !== undefined && delta !== null && isFinite(delta) && (
            <Chip size="small" color={delta >= 0 ? 'success' : 'error'} variant="outlined"
              icon={delta >= 0 ? <TrendingUpRounded /> : <TrendingDownRounded />} label={`${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`} />
          )}
          {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
        </Stack>
      </CardContent>
    </Card>
  );
}

export const STATUS_COLORS = { completed: 'success', refunded: 'warning', void: 'default' };
export const METHOD_LABELS = { cash: 'Cash', card: 'Card', mobile: 'Mobile wallet', bank: 'Bank transfer', other: 'Other' };

/** const [confirm, dialog] = useConfirm();  await confirm({ title, message }) → true/false */
export function useConfirm() {
  const [state, setState] = useState(null);
  const confirm = useCallback((opts) => new Promise((resolve) => setState({ ...opts, resolve })), []);
  const close = (v) => { state?.resolve(v); setState(null); };
  const dialog = (
    <Dialog open={!!state} onClose={() => close(false)} maxWidth="xs" fullWidth>
      <DialogTitle>{state?.title || 'Are you sure?'}</DialogTitle>
      {state?.message && <DialogContent><DialogContentText>{state.message}</DialogContentText></DialogContent>}
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={() => close(false)}>Cancel</Button>
        <Button variant="contained" color={state?.color || 'error'} onClick={() => close(true)}>{state?.confirmText || 'Confirm'}</Button>
      </DialogActions>
    </Dialog>
  );
  return [confirm, dialog];
}

export function downloadCsv(filename, rows, columns) {
  const esc = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = [columns.map((c) => esc(c.header)).join(','), ...rows.map((r) => columns.map((c) => esc(typeof c.value === 'function' ? c.value(r) : r[c.value])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

/** "Powered by T&S POS": the product brand, shown under each client's own branding. */
export function PoweredBy({ dark = false, size = 'small', sx }) {
  const h = size === 'large' ? 28 : 18;
  return (
    <Stack direction="row" spacing={0.75} component="a" href="#" onClick={(e) => e.preventDefault()} aria-label="Powered by T&S POS"
      sx={{ alignItems: 'center', justifyContent: 'center', textDecoration: 'none', color: dark ? 'rgba(255,255,255,.7)' : 'text.secondary', ...sx }}>
      <Typography component="span" sx={{ fontSize: size === 'large' ? 13 : 11, fontWeight: 600, color: 'inherit' }}>Powered by</Typography>
      <Box component="img" src={dark ? PRODUCT.logoWhite : PRODUCT.logo} alt="T&S POS" sx={{ height: h, display: 'block' }} />
    </Stack>
  );
}
