import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Avatar, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid, IconButton, InputAdornment,
  List, ListItem, ListItemText, MenuItem, Stack, Switch, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import AddRounded from '@mui/icons-material/AddRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import InventoryRounded from '@mui/icons-material/InventoryRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import FileDownloadRounded from '@mui/icons-material/FileDownloadRounded';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useFormat, useSettings } from '../context/SettingsContext';
import { PageHeader, downloadCsv, useConfirm } from '../components/common';
import LabelPrinter, { makeEan13 } from '../components/LabelPrinter';
import { shopType } from '../const/shopTypes';
import { CategoryIcon } from '../const/categoryIcons';
import BarcodeScanner from '../components/BarcodeScanner';
import { Barcode, fmtQty } from '../components/Receipt';
import QrCodeScannerRounded from '@mui/icons-material/QrCodeScannerRounded';
import LocalPrintshopRounded from '@mui/icons-material/LocalPrintshopRounded';
import ScaleRounded from '@mui/icons-material/ScaleRounded';

const EMPTY = { name: '', sku: '', barcode: '', description: '', category_id: '', tax_rate_id: '', price: '', cost: '', stock: 0, unit: 'pc', track_stock: true, active: true, image_url: '', sold_by_weight: false };

function ProductDialog({ open, product, categories, taxRates, onClose, onSaved }) {
  const { enqueueSnackbar } = useSnackbar();
  const { settings } = useSettings();
  const [scan, setScan] = useState(false);
  const fmt = useFormat();
  const [f, setF] = useState(EMPTY);
  useEffect(() => {
    if (!open) return;
    setF(product ? { ...EMPTY, ...product, barcode: product.barcode || '', category_id: product.category_id || '', tax_rate_id: product.tax_rate_id || '', image_url: product.image_url || '' }
      : { ...EMPTY, sku: `SKU-${Date.now().toString().slice(-6)}`, tax_rate_id: taxRates.find((t) => t.is_default)?.id || '',
        track_stock: shopType(settings.business_type).trackStock });
  }, [open, product, taxRates]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const margin = f.price > 0 ? ((f.price - f.cost) / f.price) * 100 : 0;

  const save = async () => {
    try {
      const body = { ...f, price: Number(f.price), cost: Number(f.cost || 0) };
      const saved = product ? await api.put(`/products/${product.id}`, body) : await api.post('/products', body);
      enqueueSnackbar(product ? 'Product updated' : 'Product created', { variant: 'success' });
      onSaved(saved);
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  const money = { input: { startAdornment: <InputAdornment position="start">{fmt.currencySymbol}</InputAdornment> }, htmlInput: { min: 0, step: 'any' } };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{product ? 'Edit product' : 'New product'}</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ pt: 1 }}>
          <Grid size={{ xs: 12, md: 8 }}><TextField fullWidth required label="Name" value={f.name} onChange={set('name')} autoFocus /></Grid>
          <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth select label="Category" value={f.category_id} onChange={set('category_id')}>
            <MenuItem value="">— None —</MenuItem>
            {categories.map((c) => <MenuItem key={c.id} value={c.id}><CategoryIcon name={c.icon} fontSize="small" sx={{ mr: 1, color: c.color, verticalAlign: 'middle' }} />{c.name}</MenuItem>)}
          </TextField></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth required label="SKU" value={f.sku} onChange={set('sku')} /></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth label="Barcode" value={f.barcode} onChange={set('barcode')} helperText="Scan the pack, or generate one"
            slotProps={{ input: { endAdornment: (
              <InputAdornment position="end">
                <Tooltip title="Scan with camera"><IconButton size="small" onClick={() => setScan(true)}><QrCodeScannerRounded fontSize="small" /></IconButton></Tooltip>
                {!f.barcode && <Button size="small" onClick={() => setF({ ...f, barcode: makeEan13() })}>Generate</Button>}
              </InputAdornment>) } }} />
            {f.barcode && <Box sx={{ mt: 1, p: 1, bgcolor: '#fff', borderRadius: 1, textAlign: 'center' }}><Barcode value={f.barcode} height={34} width={1.3} fontSize={10} /></Box>}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth label="Unit" value={f.unit} onChange={set('unit')} helperText={f.sold_by_weight ? 'Price is per this unit, e.g. kg, 100g, L, m' : 'pc, pack, box, bottle…'} /></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth required type="number" label="Selling price" value={f.price} onChange={set('price')} slotProps={money} /></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth type="number" label="Cost price" value={f.cost} onChange={set('cost')} slotProps={money}
            helperText={f.price ? `Margin ${margin.toFixed(1)}%` : ' '} /></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth select label="Tax rate" value={f.tax_rate_id} onChange={set('tax_rate_id')}>
            <MenuItem value="">No tax</MenuItem>
            {taxRates.map((t) => <MenuItem key={t.id} value={t.id}>{t.name} ({t.rate}%)</MenuItem>)}
          </TextField></Grid>
          {!product && <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth type="number" label="Opening stock" value={f.stock} onChange={set('stock')} /></Grid>}
          <Grid size={{ xs: 12, sm: product ? 12 : 8 }}><TextField fullWidth label="Image URL (optional)" value={f.image_url} onChange={set('image_url')} /></Grid>
          <Grid size={12}><TextField fullWidth multiline minRows={2} label="Description" value={f.description || ''} onChange={set('description')} /></Grid>
          <Grid size={12}>
            <FormControlLabel control={<Switch checked={f.sold_by_weight} onChange={(e) => setF({ ...f, sold_by_weight: e.target.checked, unit: e.target.checked && f.unit === 'pc' ? 'kg' : f.unit })} />}
              label="Sold by weight / measure (asks for the kg, L or m at the till)" />
            <FormControlLabel control={<Switch checked={f.track_stock} onChange={set('track_stock')} />} label="Track stock" />
            <FormControlLabel control={<Switch checked={f.active} onChange={set('active')} />} label="Active (shown at the till)" />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save} disabled={!f.name || !f.sku || f.price === ''}>Save</Button>
      </DialogActions>
      <BarcodeScanner open={scan} continuous={false} title="Scan the product's barcode" onClose={() => setScan(false)} onDetected={(code) => setF((x) => ({ ...x, barcode: code }))} />
    </Dialog>
  );
}

function StockDialog({ product, onClose, onSaved }) {
  const { enqueueSnackbar } = useSnackbar();
  const fmt = useFormat();
  const [mode, setMode] = useState('restock');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [history, setHistory] = useState([]);
  useEffect(() => {
    if (!product) return;
    setMode('restock'); setQty(''); setNote('');
    api.get(`/products/${product.id}`).then((p) => setHistory(p.movements)).catch(() => {});
  }, [product]);
  const change = mode === 'count' ? Number(qty) - (product?.stock || 0) : mode === 'restock' ? Number(qty) : -Number(qty);

  const save = async () => {
    try {
      const r = await api.post(`/products/${product.id}/stock`, { change, reason: mode === 'remove' ? 'damage' : mode, note });
      enqueueSnackbar(`Stock is now ${r.stock}`, { variant: 'success' }); onSaved();
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };
  return (
    <Dialog open={!!product} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Adjust stock · {product?.name}</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" sx={{ mb: 2 }}>Current stock: <b>{fmtQty(product?.stock || 0)} {product?.unit}</b></Typography>
        <ToggleButtonGroup fullWidth exclusive size="small" value={mode} onChange={(_, v) => v && setMode(v)} sx={{ mb: 2 }}>
          <ToggleButton value="restock">Receive</ToggleButton><ToggleButton value="remove">Remove / damaged</ToggleButton><ToggleButton value="count">Stock count</ToggleButton>
        </ToggleButtonGroup>
        <Stack direction="row" spacing={2}>
          <TextField fullWidth autoFocus type="number" slotProps={{ htmlInput: { step: product?.sold_by_weight ? 0.001 : 1 } }} label={mode === 'count' ? 'Counted quantity' : 'Quantity'} value={qty} onChange={(e) => setQty(e.target.value)} />
          <TextField fullWidth label="Note / reference" value={note} onChange={(e) => setNote(e.target.value)} placeholder="PO-1234" />
        </Stack>
        {qty !== '' && <Typography sx={{ mt: 1.5 }}>New stock: <b>{(product?.stock || 0) + change}</b> ({change >= 0 ? '+' : ''}{change})</Typography>}
        <Typography variant="subtitle2" sx={{ mt: 3 }}>Recent movements</Typography>
        <List dense sx={{ maxHeight: 220, overflow: 'auto' }}>
          {history.map((m) => (
            <ListItem key={m.id} secondaryAction={<Chip size="small" color={m.change > 0 ? 'success' : 'default'} label={`${m.change > 0 ? '+' : ''}${m.change}`} />}>
              <ListItemText primary={`${m.reason}${m.reference ? ` · ${m.reference}` : ''}`} secondary={`${fmt.dateTime(m.created_at)}${m.user_name ? ` · ${m.user_name}` : ''}`} />
            </ListItem>
          ))}
        </List>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={onClose}>Cancel</Button><Button variant="contained" onClick={save} disabled={!qty || change === 0}>Save</Button></DialogActions>
    </Dialog>
  );
}

export default function Products() {
  const { can } = useAuth();
  const fmt = useFormat();
  const { settings } = useSettings();
  const { enqueueSnackbar } = useSnackbar();
  const [confirm, confirmDialog] = useConfirm();
  const [params] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('search') || '');
  const [debounced, setDebounced] = useState(search);
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('true');
  const [lowOnly, setLowOnly] = useState(false);
  const [pagination, setPagination] = useState({ page: 0, pageSize: 25 });
  const [sort, setSort] = useState([{ field: 'name', sort: 'asc' }]);
  const [categories, setCategories] = useState([]);
  const [taxRates, setTaxRates] = useState([]);
  const [editing, setEditing] = useState(undefined);
  const [stockFor, setStockFor] = useState(null);
  const [labelsFor, setLabelsFor] = useState(null);
  const manage = can('manager');

  useEffect(() => { const t = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(t); }, [search]);
  useEffect(() => { api.get('/categories').then(setCategories); api.get('/tax-rates').then(setTaxRates); }, []);

  const query = useMemo(() => ({ search: debounced, category_id: categoryId, active: status, low_stock: lowOnly || undefined,
    page: pagination.page, pageSize: pagination.pageSize, sort: sort[0]?.field, order: sort[0]?.sort }), [debounced, categoryId, status, lowOnly, pagination, sort]);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/products', query).then((r) => { setRows(r.rows); setTotal(r.total); })
      .catch((e) => enqueueSnackbar(e.message, { variant: 'error' })).finally(() => setLoading(false));
  }, [query, enqueueSnackbar]);
  useEffect(load, [load]);

  const remove = async (p) => {
    if (!(await confirm({ title: `Delete ${p.name}?`, message: 'Products with sales history are archived instead of deleted.', confirmText: 'Delete' }))) return;
    try { const r = await api.del(`/products/${p.id}`); enqueueSnackbar(r.archived ? 'Product archived' : 'Product deleted'); load(); }
    catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  const exportCsv = async () => {
    const r = await api.get('/products', { ...query, page: 0, pageSize: 500 });
    downloadCsv('products.csv', r.rows, [
      { header: 'SKU', value: 'sku' }, { header: 'Barcode', value: 'barcode' }, { header: 'Name', value: 'name' }, { header: 'Category', value: 'category_name' },
      { header: `Price (${settings.currency})`, value: 'price' }, { header: 'Cost', value: 'cost' }, { header: 'Tax', value: 'tax_name' }, { header: 'Stock', value: 'stock' }, { header: 'Active', value: 'active' },
    ]);
  };

  const columns = [
    { field: 'name', headerName: 'Product', flex: 1.6, minWidth: 220, renderCell: ({ row }) => (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', height: '100%' }}>
        <Avatar variant="rounded" src={row.image_url || undefined} sx={{ bgcolor: `${row.category_color || '#64748B'}22`, color: row.category_color || 'text.secondary', width: 36, height: 36 }}><CategoryIcon name={row.category_icon} fontSize="small" /></Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{row.name}{row.sold_by_weight && <ScaleRounded sx={{ fontSize: 14, ml: 0.5, verticalAlign: 'middle', opacity: 0.6 }} />}</Typography>
          <Typography variant="caption" color="text.secondary">{row.sku}{row.barcode ? ` · ${row.barcode}` : ''}</Typography>
        </Box>
      </Stack>) },
    { field: 'category_name', headerName: 'Category', flex: 0.8, minWidth: 130, renderCell: ({ row }) => row.category_name &&
      <Chip size="small" label={row.category_name} sx={{ bgcolor: `${row.category_color}22`, color: 'text.primary' }} /> },
    { field: 'price', headerName: 'Price', type: 'number', minWidth: 110, valueFormatter: (v, r) => `${fmt.money(v)}${r.sold_by_weight ? `/${r.unit}` : ''}` },
    { field: 'cost', headerName: 'Cost', type: 'number', minWidth: 100, sortable: false, valueFormatter: (v) => fmt.money(v) },
    { field: 'margin', headerName: 'Margin', type: 'number', minWidth: 90, sortable: false, valueGetter: (_, r) => (r.price ? ((r.price - r.cost) / r.price) * 100 : 0), valueFormatter: (v) => `${v.toFixed(0)}%` },
    { field: 'tax_name', headerName: 'Tax', minWidth: 110, sortable: false },
    { field: 'stock', headerName: 'Stock', type: 'number', minWidth: 110, renderCell: ({ row }) => !row.track_stock ? <Typography variant="caption" color="text.secondary">Not tracked</Typography> :
      <Chip size="small" variant={row.stock > settings.low_stock_threshold ? 'outlined' : 'filled'}
        color={row.stock <= 0 ? 'error' : row.stock <= settings.low_stock_threshold ? 'warning' : 'default'} label={`${fmtQty(row.stock)} ${row.unit}`} /> },
    { field: 'active', headerName: 'Status', minWidth: 100, sortable: false, renderCell: ({ value }) => <Chip size="small" color={value ? 'success' : 'default'} variant="outlined" label={value ? 'Active' : 'Archived'} /> },
    ...(manage ? [{ field: 'actions', headerName: '', sortable: false, width: 160, align: 'right', renderCell: ({ row }) => (
      <Stack direction="row" sx={{ justifyContent: 'flex-end', alignItems: 'center', height: '100%' }}>
        <Tooltip title="Adjust stock"><IconButton size="small" onClick={() => setStockFor(row)}><InventoryRounded fontSize="small" /></IconButton></Tooltip>
        <Tooltip title="Print label"><IconButton size="small" onClick={() => setLabelsFor([row])}><LocalPrintshopRounded fontSize="small" /></IconButton></Tooltip>
        <Tooltip title="Edit"><IconButton size="small" onClick={() => setEditing(row)}><EditRounded fontSize="small" /></IconButton></Tooltip>
        {can('admin') && <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => remove(row)}><DeleteOutlineRounded fontSize="small" /></IconButton></Tooltip>}
      </Stack>) }] : []),
  ];

  return (
    <>
      <PageHeader title="Products" subtitle={`${fmt.number(total)} products`}
        actions={<>
          <Button variant="outlined" startIcon={<FileDownloadRounded />} onClick={exportCsv}>Export</Button>
          <Button variant="outlined" startIcon={<LocalPrintshopRounded />} onClick={() => setLabelsFor([])}>Print labels</Button>
          {manage && <Button variant="contained" startIcon={<AddRounded />} onClick={() => setEditing(null)}>Add product</Button>}
        </>} />
      <Card>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ p: 2 }}>
          <TextField placeholder="Search name, SKU, barcode" value={search} onChange={(e) => { setSearch(e.target.value); setPagination((p) => ({ ...p, page: 0 })); }} sx={{ flex: 1 }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> } }} />
          <TextField select label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} sx={{ minWidth: 180 }}>
            <MenuItem value="">All categories</MenuItem>
            {categories.map((c) => <MenuItem key={c.id} value={c.id}><CategoryIcon name={c.icon} fontSize="small" sx={{ mr: 1, color: c.color, verticalAlign: 'middle' }} />{c.name}</MenuItem>)}
          </TextField>
          <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 140 }}>
            <MenuItem value="">All</MenuItem><MenuItem value="true">Active</MenuItem><MenuItem value="false">Archived</MenuItem>
          </TextField>
          <FormControlLabel control={<Switch checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />} label="Low stock" />
        </Stack>
        <DataGrid autoHeight rows={rows} columns={columns} rowCount={total} loading={loading} rowHeight={60}
          paginationMode="server" sortingMode="server" paginationModel={pagination} onPaginationModelChange={setPagination}
          sortModel={sort} onSortModelChange={(m) => setSort(m.length ? m : [{ field: 'name', sort: 'asc' }])}
          pageSizeOptions={[10, 25, 50, 100]} disableRowSelectionOnClick disableColumnMenu
          sx={{ border: 0, '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', lineHeight: 1.43 } }} />
      </Card>
      {manage && <ProductDialog open={editing !== undefined} product={editing} categories={categories} taxRates={taxRates}
        onClose={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); load(); }} />}
      <LabelPrinter open={!!labelsFor} initial={labelsFor || []} onClose={() => setLabelsFor(null)} />
      <StockDialog product={stockFor} onClose={() => setStockFor(null)} onSaved={() => { setStockFor(null); load(); }} />
      {confirmDialog}
    </>
  );
}
