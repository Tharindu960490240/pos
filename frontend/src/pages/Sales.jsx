import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Card, Chip, InputAdornment, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import SearchRounded from '@mui/icons-material/SearchRounded';
import FileDownloadRounded from '@mui/icons-material/FileDownloadRounded';
import UndoRounded from '@mui/icons-material/UndoRounded';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useFormat } from '../context/SettingsContext';
import { METHOD_LABELS, PageHeader, STATUS_COLORS, downloadCsv, useConfirm } from '../components/common';
import { ReceiptDialog } from '../components/Receipt';
import { useLoading } from '../components/ui/LoadingSpinner';
import BarcodeScanner from '../components/BarcodeScanner';
import QrCodeScannerRounded from '@mui/icons-material/QrCodeScannerRounded';
import { IconButton, Tooltip } from '@mui/material';
import { ORDER_TYPE_LABELS } from '../components/Receipt';

export default function Sales() {
  const fmt = useFormat();
  const { can } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const [confirm, confirmDialog] = useConfirm();
  const spinner = useLoading();
  const [params, setParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ search: '', status: '', payment_method: '', from: '', to: '' });
  const [debounced, setDebounced] = useState(f);
  const [pagination, setPagination] = useState({ page: 0, pageSize: 25 });
  const [sale, setSale] = useState(null);
  const [scan, setScan] = useState(false);

  useEffect(() => { const t = setTimeout(() => setDebounced(f), 300); return () => clearTimeout(t); }, [f]);
  const load = useCallback(() => {
    setLoading(true);
    api.get('/sales', { ...debounced, page: pagination.page, pageSize: pagination.pageSize })
      .then((r) => { setRows(r.rows); setTotal(r.total); setRevenue(r.revenue); })
      .catch((e) => enqueueSnackbar(e.message, { variant: 'error' })).finally(() => setLoading(false));
  }, [debounced, pagination, enqueueSnackbar]);
  useEffect(load, [load]);

  const open = (id) => spinner.run(api.get(`/sales/${id}`)).then(setSale).catch((e) => enqueueSnackbar(e.message, { variant: 'error' }));
  useEffect(() => { const id = params.get('open'); if (id) { open(id); setParams({}, { replace: true }); } }, []); // eslint-disable-line

  const refund = async () => {
    if (!(await confirm({ title: `Refund ${sale.invoice_no}?`, message: `${fmt.money(sale.total)} will be marked as refunded and items returned to stock.`, confirmText: 'Refund', color: 'warning' }))) return;
    try { setSale(await spinner.run(api.post(`/sales/${sale.id}/refund`, { reason: 'Refunded at counter' }), 'Processing refund')); enqueueSnackbar('Sale refunded', { variant: 'success' }); load(); }
    catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPagination((p) => ({ ...p, page: 0 })); };
  const columns = [
    { field: 'invoice_no', headerName: 'Invoice', minWidth: 130, renderCell: ({ value }) => <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>{value}</Typography> },
    { field: 'created_at', headerName: 'Date', minWidth: 170, flex: 0.8, valueFormatter: (v) => fmt.dateTime(v) },
    { field: 'customer_name', headerName: 'Customer', minWidth: 150, flex: 1, valueGetter: (v, r) => v || [r.order_number && `#${r.order_number}`, ORDER_TYPE_LABELS[r.order_type], r.order_ref].filter(Boolean).join(' · ') || 'Walk-in' },
    { field: 'cashier_name', headerName: 'Cashier', minWidth: 130, flex: 0.8 },
    { field: 'item_count', headerName: 'Items', type: 'number', minWidth: 70 },
    { field: 'payment_method', headerName: 'Payment', minWidth: 120, valueFormatter: (v) => METHOD_LABELS[v] },
    { field: 'status', headerName: 'Status', minWidth: 110, renderCell: ({ value }) => <Chip size="small" variant="outlined" color={STATUS_COLORS[value]} label={value} /> },
    { field: 'total', headerName: 'Total', type: 'number', minWidth: 120, renderCell: ({ value, row }) => (
      <Typography variant="body2" sx={{ fontWeight: 700, textDecoration: row.status === 'refunded' ? 'line-through' : 'none' }}>{fmt.money(value)}</Typography>) },
  ];

  return (
    <>
      <PageHeader title="Sales" subtitle={`${fmt.number(total)} transactions · ${fmt.money(revenue)} completed`}
        actions={<Button variant="outlined" startIcon={<FileDownloadRounded />} onClick={async () => {
          const r = await api.get('/sales', { ...debounced, pageSize: 500 });
          downloadCsv('sales.csv', r.rows, [{ header: 'Invoice', value: 'invoice_no' }, { header: 'Date', value: (s) => fmt.dateTime(s.created_at) },
            { header: 'Customer', value: 'customer_name' }, { header: 'Cashier', value: 'cashier_name' }, { header: 'Payment', value: 'payment_method' },
            { header: 'Status', value: 'status' }, { header: 'Subtotal', value: 'subtotal' }, { header: 'Discount', value: 'discount' }, { header: 'Tax', value: 'tax_total' }, { header: 'Total', value: 'total' }]);
        }}>Export</Button>} />
      <Card>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ p: 2 }}>
          <TextField placeholder="Invoice # or customer" value={f.search} onChange={set('search')} sx={{ flex: 1 }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment>,
              endAdornment: <InputAdornment position="end"><Tooltip title="Scan the barcode on a receipt"><IconButton edge="end" onClick={() => setScan(true)}><QrCodeScannerRounded /></IconButton></Tooltip></InputAdornment> } }} />
          <TextField type="date" label="From" value={f.from} onChange={set('from')} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField type="date" label="To" value={f.to} onChange={set('to')} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField select label="Status" value={f.status} onChange={set('status')} sx={{ minWidth: 130 }}>
            <MenuItem value="">All</MenuItem>{Object.keys(STATUS_COLORS).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </TextField>
          <TextField select label="Payment" value={f.payment_method} onChange={set('payment_method')} sx={{ minWidth: 150 }}>
            <MenuItem value="">All</MenuItem>{Object.entries(METHOD_LABELS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </TextField>
        </Stack>
        <DataGrid autoHeight rows={rows} columns={columns} rowCount={total} loading={loading} rowHeight={52}
          paginationMode="server" paginationModel={pagination} onPaginationModelChange={setPagination} pageSizeOptions={[10, 25, 50, 100]}
          disableRowSelectionOnClick disableColumnMenu disableColumnSorting onRowClick={({ row }) => open(row.id)}
          sx={{ border: 0, '& .MuiDataGrid-row': { cursor: 'pointer' }, '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', lineHeight: 1.43 } }} />
      </Card>
      <ReceiptDialog sale={sale} onClose={() => setSale(null)}
        actions={can('manager') && sale?.status === 'completed' && <Button color="warning" startIcon={<UndoRounded />} onClick={refund}>Refund</Button>} />
      <BarcodeScanner open={scan} continuous={false} title="Scan the receipt barcode" onClose={() => setScan(false)}
        onDetected={(code) => { setF((x) => ({ ...x, search: code })); setPagination((p) => ({ ...p, page: 0 })); }} />
      {confirmDialog}
    </>
  );
}
