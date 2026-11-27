import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Autocomplete, Badge, Box, Button, ButtonBase, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Drawer, IconButton,
  InputAdornment, List, ListItem, ListItemButton, ListItemText, Paper, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography,
  useMediaQuery,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import SearchRounded from '@mui/icons-material/SearchRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import RemoveRounded from '@mui/icons-material/RemoveRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import PersonAddAlt1Rounded from '@mui/icons-material/PersonAddAlt1Rounded';
import LocalOfferRounded from '@mui/icons-material/LocalOfferRounded';
import PauseCircleOutlineRounded from '@mui/icons-material/PauseCircleOutlineRounded';
import PlayCircleOutlineRounded from '@mui/icons-material/PlayCircleOutlineRounded';
import ShoppingCartRounded from '@mui/icons-material/ShoppingCartRounded';
import PaymentsRounded from '@mui/icons-material/PaymentsRounded';
import CreditCardRounded from '@mui/icons-material/CreditCardRounded';
import PhoneIphoneRounded from '@mui/icons-material/PhoneIphoneRounded';
import AccountBalanceRounded from '@mui/icons-material/AccountBalanceRounded';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import QrCodeScannerRounded from '@mui/icons-material/QrCodeScannerRounded';
import RemoveShoppingCartRounded from '@mui/icons-material/RemoveShoppingCartRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import { api } from '../api/client';
import { useFormat, useSettings } from '../context/SettingsContext';
import { priceCart, quickCash, roundMoney } from '../utils/pricing';
import { ReceiptDialog, ORDER_TYPE_LABELS, fmtQty } from '../components/Receipt';
import BarcodeScanner, { beep } from '../components/BarcodeScanner';
import ScaleRounded from '@mui/icons-material/ScaleRounded';
import { CategoryIcon } from '../const/categoryIcons';
import EditRounded from '@mui/icons-material/EditRounded';
import TakeoutDiningRounded from '@mui/icons-material/TakeoutDiningRounded';
import TableRestaurantRounded from '@mui/icons-material/TableRestaurantRounded';
import DeliveryDiningRounded from '@mui/icons-material/DeliveryDiningRounded';
import { useLoading } from '../components/ui/LoadingSpinner';

const HELD_KEY = 'pos_held_sales';
const loadHeld = () => { try { return JSON.parse(localStorage.getItem(HELD_KEY)) || []; } catch { return []; } };
const saveHeld = (v) => { try { localStorage.setItem(HELD_KEY, JSON.stringify(v)); } catch { /* ignore */ } };

const METHODS = [
  ['cash', 'Cash', <PaymentsRounded key="c" />], ['card', 'Card', <CreditCardRounded key="k" />],
  ['mobile', 'Mobile', <PhoneIphoneRounded key="m" />], ['bank', 'Bank', <AccountBalanceRounded key="b" />],
  ['other', 'Other', <MoreHorizRounded key="o" />],
];

function ProductTile({ p, inCart, onAdd }) {
  const fmt = useFormat();
  const out = p.track_stock && p.stock - inCart <= 0;
  return (
    <ButtonBase onClick={() => onAdd(p)} disabled={out} focusRipple
      sx={(t) => ({ display: 'block', textAlign: 'left', borderRadius: 3, overflow: 'hidden', border: 1,
        borderColor: inCart ? 'primary.main' : 'divider', bgcolor: 'background.paper', opacity: out ? 0.45 : 1,
        transition: 'transform .12s, box-shadow .12s', '&:hover': { transform: 'translateY(-2px)', boxShadow: t.shadows[4] } })}>
      <Box sx={{ height: 78, display: 'grid', placeItems: 'center', fontSize: 34, position: 'relative',
        background: (t) => p.image_url ? `center/cover url(${p.image_url})` : `linear-gradient(135deg, ${alpha(p.category_color || t.palette.primary.main, 0.25)}, ${alpha(p.category_color || t.palette.primary.main, 0.08)})` }}>
        {!p.image_url && <CategoryIcon name={p.category_icon} sx={{ fontSize: 40, color: p.category_color || 'primary.main' }} />}
        {p.sold_by_weight && <ScaleRounded sx={{ position: 'absolute', top: 8, left: 8, fontSize: 18, opacity: 0.6 }} />}
        {inCart > 0 && <Chip size="small" color="primary" label={p.sold_by_weight ? `${fmtQty(inCart)} ${p.unit}` : `×${inCart}`} sx={{ position: 'absolute', top: 6, right: 6, height: 22, fontWeight: 800 }} />}
      </Box>
      <Box sx={{ p: 1.25 }}>
        <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.25, height: 36, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          {p.name}
        </Typography>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 0.5 }}>
          <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 800 }}>{fmt.money(p.price)}{p.sold_by_weight ? <Typography component="span" variant="caption" color="text.secondary">/{p.unit}</Typography> : null}</Typography>
          {p.track_stock && (
            <Typography variant="caption" color={p.stock <= 0 ? 'error' : p.stock < 12 ? 'warning.main' : 'text.secondary'} sx={{ fontWeight: 600 }}>
              {p.stock <= 0 ? 'Out' : `${fmtQty(p.stock)} ${p.unit}`}
            </Typography>
          )}
        </Stack>
      </Box>
    </ButtonBase>
  );
}

function CustomerPicker({ value, onChange }) {
  const [options, setOptions] = useState([]);
  const [input, setInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const { enqueueSnackbar } = useSnackbar();

  useEffect(() => {
    const t = setTimeout(() => api.get('/customers', { search: input, pageSize: 15, sort: 'total_spent', order: 'desc' }).then((r) => setOptions(r.rows)).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [input]);

  const create = async () => {
    try {
      const c = await api.post('/customers', form);
      onChange(c); setAdding(false); setForm({ name: '', phone: '', email: '' });
      enqueueSnackbar('Customer added', { variant: 'success' });
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  return (
    <>
      <Stack direction="row" spacing={1}>
        <Autocomplete fullWidth size="small" value={value} options={options} filterOptions={(x) => x}
          getOptionLabel={(o) => o.name} isOptionEqualToValue={(a, b) => a.id === b.id}
          onChange={(_, v) => onChange(v)} onInputChange={(_, v) => setInput(v)}
          renderOption={(props, o) => (
            <li {...props} key={o.id}>
              <ListItemText primary={o.name} secondary={[o.phone, `${o.loyalty_points} pts`].filter(Boolean).join(' · ')} />
            </li>
          )}
          renderInput={(params) => <TextField {...params} placeholder="Walk-in customer" />} />
        <Tooltip title="New customer"><IconButton onClick={() => setAdding(true)} sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}><PersonAddAlt1Rounded fontSize="small" /></IconButton></Tooltip>
      </Stack>
      <Dialog open={adding} onClose={() => setAdding(false)} maxWidth="xs" fullWidth>
        <DialogTitle>New customer</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Name" required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <TextField label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="contained" onClick={create} disabled={!form.name.trim()}>Add</Button></DialogActions>
      </Dialog>
    </>
  );
}

function DiscountDialog({ open, onClose, subtotal, value, onApply }) {
  const fmt = useFormat();
  const [mode, setMode] = useState('percent');
  const [amount, setAmount] = useState('');
  useEffect(() => { if (open) { setMode('percent'); setAmount(''); } }, [open]);
  const computed = mode === 'percent' ? (subtotal * (Number(amount) || 0)) / 100 : Number(amount) || 0;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Order discount</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <ToggleButtonGroup fullWidth exclusive size="small" value={mode} onChange={(_, v) => v && setMode(v)}>
            <ToggleButton value="percent">Percent %</ToggleButton>
            <ToggleButton value="amount">Amount {fmt.currencySymbol}</ToggleButton>
          </ToggleButtonGroup>
          <TextField autoFocus type="number" label={mode === 'percent' ? 'Discount %' : 'Discount amount'} value={amount}
            onChange={(e) => setAmount(e.target.value)} slotProps={{ htmlInput: { min: 0, step: 'any' } }} />
          {mode === 'percent' && (
            <Stack direction="row" spacing={1}>{[5, 10, 15, 20, 25].map((p) => <Chip key={p} label={`${p}%`} onClick={() => setAmount(String(p))} />)}</Stack>
          )}
          <Typography color="text.secondary">Discount: <b>{fmt.money(Math.min(computed, subtotal))}</b></Typography>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        {value > 0 && <Button color="error" onClick={() => { onApply(0); onClose(); }}>Remove</Button>}
        <Box sx={{ flex: 1 }} />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={() => { onApply(Math.min(computed, subtotal)); onClose(); }}>Apply</Button>
      </DialogActions>
    </Dialog>
  );
}

/** Enter the weight (or any fractional quantity) for items sold by kg / L / m. */
function WeightDialog({ product, onClose, onConfirm }) {
  const fmt = useFormat();
  const [value, setValue] = useState('');
  useEffect(() => { if (product) setValue(product.editQty ? String(product.editQty) : ''); }, [product]);
  const qty = Math.round((Number(value) || 0) * 1000) / 1000;
  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.', '⌫'];
  const press = (k) => setValue((v) => (k === '⌫' ? v.slice(0, -1) : k === '.' && v.includes('.') ? v : (v + k).replace(/^0(\d)/, '$1')));
  return (
    <Dialog open={!!product} onClose={onClose} maxWidth="xs" fullWidth>
      {product && <>
        <DialogTitle>{product.name}</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" sx={{ mb: 1.5 }}>{fmt.money(product.price)} per {product.unit}. Weigh the item and enter the reading.</Typography>
          <TextField autoFocus fullWidth size="medium" type="number" label={`Quantity (${product.unit})`} value={value}
            onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && qty > 0 && onConfirm(qty)}
            slotProps={{ htmlInput: { min: 0, step: 0.005, inputMode: 'decimal' }, input: { endAdornment: <InputAdornment position="end">{product.unit}</InputAdornment> } }} />
          <Stack direction="row" spacing={1} sx={{ my: 1.5 }}>
            {[0.25, 0.5, 1, 2].map((q) => <Chip key={q} label={`${q} ${product.unit}`} onClick={() => setValue(String(q))} />)}
          </Stack>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
            {keys.map((k) => <Button key={k} variant="outlined" size="large" onClick={() => press(k)} sx={{ fontSize: 20, py: 1.25 }}>{k}</Button>)}
          </Box>
          <Typography variant="h5" sx={{ mt: 2, textAlign: 'right', fontWeight: 800 }}>{fmt.money(qty * product.price)}</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="contained" disabled={!(qty > 0)} onClick={() => onConfirm(qty)}>{product.editQty ? 'Update' : 'Add to sale'}</Button>
        </DialogActions>
      </>}
    </Dialog>
  );
}

function CheckoutDialog({ open, onClose, total, onComplete, busy }) {
  const fmt = useFormat();
  const { settings } = useSettings();
  const [method, setMethod] = useState('cash');
  const [tendered, setTendered] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => { if (open) { setMethod('cash'); setTendered(''); setNote(''); } }, [open]);
  const paid = method === 'cash' ? (tendered === '' ? total : Number(tendered)) : total;
  const change = roundMoney(paid - total, settings.currency);
  const short = paid < total;

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 0 }}>Take payment</DialogTitle>
      <DialogContent>
        <Paper variant="outlined" sx={(t) => ({ my: 2, p: 2.5, textAlign: 'center', bgcolor: alpha(t.palette.primary.main, 0.06), borderColor: alpha(t.palette.primary.main, 0.3) })}>
          <Typography variant="overline" color="text.secondary">Amount due</Typography>
          <Typography variant="h3" sx={{ fontWeight: 800 }}>{fmt.money(total)}</Typography>
        </Paper>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 1 }}>
          {METHODS.map(([v, label, icon]) => (
            <Button key={v} variant={method === v ? 'contained' : 'outlined'} onClick={() => setMethod(v)}
              sx={{ flexDirection: 'column', py: 1.25, gap: 0.5, fontSize: 12 }}>{icon}{label}</Button>
          ))}
        </Box>
        {method === 'cash' && (
          <Stack spacing={1.5} sx={{ mt: 2.5 }}>
            <TextField autoFocus fullWidth size="medium" type="number" label="Cash received" value={tendered} placeholder={String(total)}
              onChange={(e) => setTendered(e.target.value)} error={short && tendered !== ''}
              slotProps={{ htmlInput: { min: 0, step: 'any' }, input: { startAdornment: <InputAdornment position="start">{fmt.currencySymbol}</InputAdornment> } }} />
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
              {quickCash(total, settings.currency).map((v) => (
                <Chip key={v} label={v === total ? 'Exact' : fmt.money(v)} onClick={() => setTendered(String(v))} color={Number(tendered) === v ? 'primary' : 'default'} />
              ))}
            </Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between', p: 1.5, borderRadius: 2, bgcolor: short ? 'error.main' : 'success.main', color: '#fff' }}>
              <Typography sx={{ fontWeight: 700 }}>{short ? 'Still owed' : 'Change'}</Typography>
              <Typography sx={{ fontWeight: 800 }}>{fmt.money(Math.abs(change))}</Typography>
            </Stack>
          </Stack>
        )}
        <TextField fullWidth label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} sx={{ mt: 2.5 }} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={busy}>Back</Button>
        <Button variant="contained" size="large" disabled={busy || short} startIcon={<CheckCircleRounded />} sx={{ minWidth: 200 }}
          onClick={() => onComplete({ payment_method: method, amount_tendered: paid, note })}>
          {busy ? 'Processing…' : `Complete ${fmt.money(total)}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function POS() {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));
  const fmt = useFormat();
  const { settings } = useSettings();
  const { enqueueSnackbar } = useSnackbar();
  const searchRef = useRef(null);
  const loading = useLoading();

  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [cartDiscount, setCartDiscount] = useState(0);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [held, setHeld] = useState(loadHeld);
  const [heldOpen, setHeldOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [weighing, setWeighing] = useState(null);
  const [orderType, setOrderType] = useState('takeaway');
  const [orderRef, setOrderRef] = useState('');

  const loadProducts = useCallback(() => {
    api.get('/products', { active: true, pageSize: 500 }).then((r) => setProducts(r.rows)).catch((e) => enqueueSnackbar(e.message, { variant: 'error' }));
  }, [enqueueSnackbar]);
  useEffect(() => { loadProducts(); api.get('/categories').then(setCategories).catch(() => {}); }, [loadProducts]);

  // Keyboard shortcuts: F2 = search, F4 = pay, Esc clears search
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === 'F4' && cart.length) { e.preventDefault(); setCheckoutOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cart.length]);

  const filtered = useMemo(() => {
    if (!products) return [];
    const q = search.trim().toLowerCase();
    return products.filter((p) => (category === 'all' || p.category_id === category) &&
      (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.barcode || '').includes(q)));
  }, [products, category, search]);

  const qtyInCart = useMemo(() => Object.fromEntries(cart.map((l) => [l.product.id, l.qty])), [cart]);

  const add = useCallback((p, amount, { replace = false } = {}) => {
    if (p.sold_by_weight && amount === undefined) { setWeighing(p); return; } // ask for the weight first
    const qty = amount ?? 1;
    setCart((c) => {
      const i = c.findIndex((l) => l.product.id === p.id);
      const current = i >= 0 && !replace ? c[i].qty : 0;
      const next = Math.round((current + qty) * 1000) / 1000;
      if (p.track_stock && next > p.stock) { enqueueSnackbar(`Only ${fmtQty(p.stock)} ${p.unit} of "${p.name}" in stock`, { variant: 'warning' }); return c; }
      if (i >= 0) return c.map((l, j) => (j === i ? { ...l, qty: next } : l));
      return [...c, { product: p, qty, discount: 0 }];
    });
  }, [enqueueSnackbar]);

  const setQty = (id, qty) => setCart((c) => c.flatMap((l) => {
    if (l.product.id !== id) return [l];
    if (qty <= 0) return [];
    if (l.product.track_stock && qty > l.product.stock) { enqueueSnackbar(`Only ${fmtQty(l.product.stock)} in stock`, { variant: 'warning' }); return [l]; }
    return [{ ...l, qty }];
  }));

  // A code from the camera or a USB/Bluetooth scanner.
  const addByCode = useCallback(async (raw) => {
    const code = String(raw).trim();
    const exact = products?.find((p) => p.barcode === code || p.sku.toLowerCase() === code.toLowerCase());
    if (exact) { add(exact); return true; }
    try { const p = await api.get(`/products/lookup/${encodeURIComponent(code)}`); add(p); return true; }
    catch { beep(false); enqueueSnackbar(`No product with barcode ${code}`, { variant: 'warning' }); return false; }
  }, [products, add, enqueueSnackbar]);

  const onSearchKey = async (e) => {
    if (e.key === 'Escape') setSearch('');
    if (e.key !== 'Enter' || !search.trim()) return;
    // Barcode scanners type the code + Enter
    const exact = products?.find((p) => p.barcode === search.trim() || p.sku.toLowerCase() === search.trim().toLowerCase());
    if (exact) { add(exact); setSearch(''); return; }
    if (filtered.length === 1) { add(filtered[0]); setSearch(''); return; }
    try { const p = await api.get(`/products/lookup/${encodeURIComponent(search.trim())}`); add(p); setSearch(''); }
    catch { if (!filtered.length) enqueueSnackbar('No product matches that code', { variant: 'info' }); }
  };

  const totals = useMemo(() => priceCart(
    cart.map((l) => ({ unit_price: l.product.price, qty: l.qty, discount: l.discount, tax_rate: l.product.tax_rate })),
    { cartDiscount, taxInclusive: settings.tax_inclusive, currency: settings.currency },
  ), [cart, cartDiscount, settings.tax_inclusive, settings.currency]);

  const clear = () => { setCart([]); setCustomer(null); setCartDiscount(0); };

  const hold = () => {
    if (!cart.length) return;
    const next = [{ id: Date.now(), at: new Date().toISOString(), cart, customer, cartDiscount, total: totals.total }, ...held].slice(0, 20);
    setHeld(next); saveHeld(next); clear();
    enqueueSnackbar('Sale parked', { variant: 'info' });
  };
  const resume = (h) => {
    if (cart.length) hold();
    setCart(h.cart); setCustomer(h.customer); setCartDiscount(h.cartDiscount);
    const next = held.filter((x) => x.id !== h.id); setHeld(next); saveHeld(next); setHeldOpen(false);
  };

  const complete = async (payment) => {
    setBusy(true);
    try {
      const sale = await loading.run(api.post('/sales', {
        items: cart.map((l) => ({ product_id: l.product.id, qty: l.qty, discount: l.discount })),
        customer_id: customer?.id, discount: cartDiscount, ...payment,
        ...(settings.order_types ? { order_type: orderType, order_ref: orderRef } : {}),
      }), 'Processing payment');
      setCheckoutOpen(false); setCartOpen(false); clear(); setOrderRef('');
      if (settings.ask_receipt || settings.auto_print) setReceipt(sale);
      // Update local stock without a full reload
      setProducts((ps) => ps.map((p) => { const it = sale.items.find((i) => i.product_id === p.id); return it && p.track_stock ? { ...p, stock: Math.round((p.stock - it.qty) * 1000) / 1000 } : p; }));
      enqueueSnackbar(sale.order_number ? `Order #${sale.order_number} completed` : `Sale ${sale.invoice_no} completed`, { variant: 'success' });
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
    finally { setBusy(false); }
  };

  const itemCount = cart.reduce((a, l) => a + (l.product.sold_by_weight ? 1 : l.qty), 0);

  const cartPanel = (
    <Paper variant="outlined" sx={{ display: 'flex', flexDirection: 'column', height: '100%', borderRadius: wide ? 4 : 0, overflow: 'hidden' }}>
      <Box sx={{ p: 2, pb: 1.5 }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Typography variant="h6">Current sale</Typography>
          <Stack direction="row">
            <Tooltip title="Parked sales"><span><IconButton onClick={() => setHeldOpen(true)} disabled={!held.length}><Badge badgeContent={held.length} color="secondary"><PlayCircleOutlineRounded /></Badge></IconButton></span></Tooltip>
            <Tooltip title="Park this sale"><span><IconButton onClick={hold} disabled={!cart.length}><PauseCircleOutlineRounded /></IconButton></span></Tooltip>
            <Tooltip title="Clear"><span><IconButton onClick={clear} disabled={!cart.length} color="error"><RemoveShoppingCartRounded /></IconButton></span></Tooltip>
          </Stack>
        </Stack>
        {settings.order_types && (
          <Stack spacing={1} sx={{ mb: 1.25 }}>
            <ToggleButtonGroup fullWidth exclusive size="small" color="primary" value={orderType} onChange={(_, v) => v && setOrderType(v)}>
              <ToggleButton value="takeaway"><TakeoutDiningRounded fontSize="small" sx={{ mr: 0.75 }} />{ORDER_TYPE_LABELS.takeaway}</ToggleButton>
              <ToggleButton value="dine_in"><TableRestaurantRounded fontSize="small" sx={{ mr: 0.75 }} />{ORDER_TYPE_LABELS.dine_in}</ToggleButton>
              <ToggleButton value="delivery"><DeliveryDiningRounded fontSize="small" sx={{ mr: 0.75 }} />{ORDER_TYPE_LABELS.delivery}</ToggleButton>
            </ToggleButtonGroup>
            <TextField size="small" value={orderRef} onChange={(e) => setOrderRef(e.target.value)}
              placeholder={orderType === 'dine_in' ? 'Table number' : orderType === 'delivery' ? 'Name / address for the driver' : 'Name for the order (called out when ready)'} />
          </Stack>
        )}
        <CustomerPicker value={customer} onChange={setCustomer} />
      </Box>
      <Divider />
      <Box sx={{ flex: 1, overflowY: 'auto', minHeight: 120 }}>
        {!cart.length ? (
          <Stack sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', color: 'text.secondary', p: 4, textAlign: 'center' }}>
            <ShoppingCartRounded sx={{ fontSize: 56, opacity: 0.3, mb: 1 }} />
            <Typography sx={{ fontWeight: 600 }}>Cart is empty</Typography>
            <Typography variant="body2">Tap a product or scan a barcode</Typography>
          </Stack>
        ) : (
          <List dense disablePadding>
            {cart.map((l, idx) => {
              const line = totals.lines[idx];
              return (
                <ListItem key={l.product.id} divider sx={{ py: 1, pr: 1 }}>
                  <Box sx={{ flex: 1, minWidth: 0, mr: 1 }}>
                    <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{l.product.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{fmt.money(l.product.price)}{l.product.sold_by_weight ? `/${l.product.unit}` : ''} · {l.product.tax_name || 'No tax'}</Typography>
                  </Box>
                  {l.product.sold_by_weight ? (
                    <Stack direction="row" sx={{ alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 5 }}>
                      <IconButton size="small" onClick={() => setQty(l.product.id, 0)}><DeleteOutlineRounded fontSize="small" color="error" /></IconButton>
                      <Button size="small" onClick={() => setWeighing({ ...l.product, editQty: l.qty })} endIcon={<EditRounded sx={{ fontSize: '14px !important' }} />}
                        sx={{ minWidth: 0, px: 1, fontWeight: 700 }}>{fmtQty(l.qty)} {l.product.unit}</Button>
                    </Stack>
                  ) : (
                  <Stack direction="row" sx={{ alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 5 }}>
                    <IconButton size="small" onClick={() => setQty(l.product.id, l.qty - 1)}>{l.qty === 1 ? <DeleteOutlineRounded fontSize="small" color="error" /> : <RemoveRounded fontSize="small" />}</IconButton>
                    <Typography sx={{ minWidth: 26, textAlign: 'center', fontWeight: 700 }}>{l.qty}</Typography>
                    <IconButton size="small" onClick={() => setQty(l.product.id, l.qty + 1)}><AddRounded fontSize="small" /></IconButton>
                  </Stack>
                  )}
                  <Typography variant="body2" sx={{ width: 84, textAlign: 'right', fontWeight: 700 }}>{fmt.money(line?.line_total ?? 0)}</Typography>
                </ListItem>
              );
            })}
          </List>
        )}
      </Box>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Stack spacing={0.75} sx={{ mb: 2 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between' }}><Typography color="text.secondary">Subtotal · {itemCount} items</Typography><Typography>{fmt.money(totals.subtotal)}</Typography></Stack>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Button size="small" startIcon={<LocalOfferRounded />} onClick={() => setDiscountOpen(true)} disabled={!cart.length} sx={{ ml: -1 }}>
              {cartDiscount > 0 ? 'Edit discount' : 'Add discount'}
            </Button>
            <Typography color={totals.discount > 0 ? 'success.main' : 'text.secondary'}>-{fmt.money(totals.discount)}</Typography>
          </Stack>
          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography color="text.secondary">{settings.tax_inclusive ? 'Tax (included)' : 'Tax'}</Typography><Typography>{fmt.money(totals.taxTotal)}</Typography>
          </Stack>
          <Divider sx={{ my: 0.5 }} />
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Typography variant="h6">Total</Typography><Typography variant="h5" sx={{ fontWeight: 800 }}>{fmt.money(totals.total)}</Typography>
          </Stack>
        </Stack>
        <Button fullWidth variant="contained" size="large" disabled={!cart.length} onClick={() => setCheckoutOpen(true)} sx={{ py: 1.75, fontSize: 17, borderRadius: 3 }}>
          Charge {fmt.money(totals.total)}
        </Button>
        {wide && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1 }}>F2 search · F4 pay · Enter adds scanned barcode</Typography>}
      </Box>
    </Paper>
  );

  return (
    <Box sx={{ display: 'flex', gap: 2, height: { md: 'calc(100vh - 65px - 32px)' } }}>
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <TextField inputRef={searchRef} autoFocus fullWidth size="medium" placeholder="Search products, SKU or scan barcode…" value={search}
          onChange={(e) => setSearch(e.target.value)} onKeyDown={onSearchKey}
          slotProps={{ input: { sx: { bgcolor: 'background.paper', borderRadius: 3 },
            startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment>,
            endAdornment: (
              <InputAdornment position="end">
                <Tooltip title="Scan with camera"><IconButton edge="end" onClick={() => setScanOpen(true)} aria-label="Scan barcode with camera" color="primary"><QrCodeScannerRounded /></IconButton></Tooltip>
              </InputAdornment>) } }} />
        <Stack direction="row" spacing={1} sx={{ my: 1.5, overflowX: 'auto', pb: 0.5, flexShrink: 0 }}>
          <Chip label="All" color={category === 'all' ? 'primary' : 'default'} onClick={() => setCategory('all')} />
          {categories.map((c) => (
            <Chip key={c.id} label={c.name} icon={<CategoryIcon name={c.icon} sx={{ color: `${category === c.id ? '#fff' : c.color} !important` }} />} onClick={() => setCategory(c.id)} variant={category === c.id ? 'filled' : 'outlined'}
              sx={category === c.id ? { bgcolor: c.color, color: '#fff' } : {}} />
          ))}
        </Stack>
        <Box sx={{ flex: 1, overflowY: 'auto', pb: wide ? 0 : 10 }}>
          {!products ? (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1.5 }}>
              {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} variant="rounded" height={150} />)}
            </Box>
          ) : filtered.length === 0 ? (
            <Alert severity="info">No products match “{search}”.</Alert>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(auto-fill, minmax(140px, 1fr))', lg: 'repeat(auto-fill, minmax(160px, 1fr))' }, gap: 1.5 }}>
              {filtered.map((p) => <ProductTile key={p.id} p={p} inCart={qtyInCart[p.id] || 0} onAdd={(p) => add(p)} />)}
            </Box>
          )}
        </Box>
      </Box>

      {wide ? (
        <Box sx={{ width: { md: 360, lg: 400 }, flexShrink: 0 }}>{cartPanel}</Box>
      ) : (
        <>
          <Card sx={{ position: 'fixed', left: 8, right: 8, bottom: 8, zIndex: 10, p: 1, boxShadow: 6 }}>
            <Button fullWidth variant="contained" size="large" onClick={() => setCartOpen(true)} startIcon={<Badge badgeContent={itemCount} color="secondary"><ShoppingCartRounded /></Badge>}>
              View cart · {fmt.money(totals.total)}
            </Button>
          </Card>
          <Drawer anchor="bottom" open={cartOpen} onClose={() => setCartOpen(false)} slotProps={{ paper: { sx: { height: '92vh', borderTopLeftRadius: 16, borderTopRightRadius: 16 } } }}>
            {cartPanel}
          </Drawer>
        </>
      )}

      <DiscountDialog open={discountOpen} onClose={() => setDiscountOpen(false)} subtotal={totals.subtotal} value={cartDiscount} onApply={setCartDiscount} />
      <CheckoutDialog open={checkoutOpen} onClose={() => setCheckoutOpen(false)} total={totals.total} onComplete={complete} busy={busy} />
      <BarcodeScanner open={scanOpen} onClose={() => setScanOpen(false)} onDetected={addByCode} title="Scan items" />
      <WeightDialog product={weighing} onClose={() => setWeighing(null)}
        onConfirm={(qty) => { add(weighing, qty, { replace: !!weighing.editQty }); setWeighing(null); }} />
      <ReceiptDialog sale={receipt} autoPrint={settings.auto_print} onClose={() => { setReceipt(null); setTimeout(() => searchRef.current?.focus(), 100); }}
        actions={<Button variant="outlined" onClick={() => setReceipt(null)}>New sale</Button>} />

      <Dialog open={heldOpen} onClose={() => setHeldOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Parked sales</DialogTitle>
        <List sx={{ pt: 0 }}>
          {held.map((h) => (
            <ListItem key={h.id} disablePadding secondaryAction={
              <IconButton edge="end" onClick={() => { const n = held.filter((x) => x.id !== h.id); setHeld(n); saveHeld(n); }}><DeleteOutlineRounded /></IconButton>}>
              <ListItemButton onClick={() => resume(h)}>
                <ListItemText primary={`${fmt.money(h.total)} · ${h.cart.length} lines`} secondary={`${h.customer?.name || 'Walk-in'} · ${fmt.time(h.at)}`} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Dialog>
    </Box>
  );
}
