import { useCallback, useEffect, useState } from 'react';
import {
  Avatar, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, IconButton, InputAdornment, List, ListItem,
  ListItemText, Stack, TextField, Tooltip, Typography,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import AddRounded from '@mui/icons-material/AddRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import FileDownloadRounded from '@mui/icons-material/FileDownloadRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import StickyNote2Rounded from '@mui/icons-material/StickyNote2Rounded';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useFormat } from '../context/SettingsContext';
import { PageHeader, STATUS_COLORS, downloadCsv, useConfirm } from '../components/common';

const EMPTY = { name: '', email: '', phone: '', address: '', country: '', notes: '' };

export default function Customers() {
  const fmt = useFormat();
  const { can } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const [confirm, confirmDialog] = useConfirm();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [pagination, setPagination] = useState({ page: 0, pageSize: 25 });
  const [sort, setSort] = useState([{ field: 'total_spent', sort: 'desc' }]);
  const [edit, setEdit] = useState(null);
  const [view, setView] = useState(null);

  useEffect(() => { const t = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(t); }, [search]);
  const load = useCallback(() => {
    setLoading(true);
    api.get('/customers', { search: debounced, page: pagination.page, pageSize: pagination.pageSize, sort: sort[0]?.field, order: sort[0]?.sort })
      .then((r) => { setRows(r.rows); setTotal(r.total); }).finally(() => setLoading(false));
  }, [debounced, pagination, sort]);
  useEffect(load, [load]);

  const save = async () => {
    try {
      if (edit.id) await api.put(`/customers/${edit.id}`, edit); else await api.post('/customers', edit);
      enqueueSnackbar('Customer saved', { variant: 'success' }); setEdit(null); load();
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };
  const remove = async (c) => {
    if (!(await confirm({ title: `Delete ${c.name}?`, message: 'Their past sales are kept but will show as walk-in.' }))) return;
    await api.del(`/customers/${c.id}`); setView(null); load();
  };
  const openView = (id) => api.get(`/customers/${id}`).then(setView);

  const columns = [
    { field: 'name', headerName: 'Customer', flex: 1.4, minWidth: 220, renderCell: ({ row }) => (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', height: '100%' }}>
        <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 14 }}>{row.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</Avatar>
        <Box sx={{ minWidth: 0 }}><Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{row.name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap>{row.email || row.phone}</Typography></Box>
      </Stack>) },
    { field: 'phone', headerName: 'Phone', flex: 1, minWidth: 150, sortable: false },
    { field: 'visits', headerName: 'Visits', type: 'number', minWidth: 90 },
    { field: 'total_spent', headerName: 'Lifetime spend', type: 'number', minWidth: 140, valueFormatter: (v) => fmt.money(v) },
    { field: 'loyalty_points', headerName: 'Points', type: 'number', minWidth: 90, renderCell: ({ value }) => <Chip size="small" color="secondary" variant="outlined" label={fmt.number(value)} /> },
    { field: 'last_visit', headerName: 'Last visit', minWidth: 140, valueFormatter: (v) => fmt.date(v) },
    { field: 'actions', headerName: '', width: 60, sortable: false, renderCell: ({ row }) => <IconButton size="small" onClick={(e) => { e.stopPropagation(); setEdit(row); }}><EditRounded fontSize="small" /></IconButton> },
  ];

  return (
    <>
      <PageHeader title="Customers" subtitle={`${fmt.number(total)} customers`}
        actions={<>
          <Button variant="outlined" startIcon={<FileDownloadRounded />} onClick={async () => {
            const r = await api.get('/customers', { search: debounced, pageSize: 500 });
            downloadCsv('customers.csv', r.rows, [{ header: 'Name', value: 'name' }, { header: 'Email', value: 'email' }, { header: 'Phone', value: 'phone' },
              { header: 'Visits', value: 'visits' }, { header: 'Total spent', value: 'total_spent' }, { header: 'Points', value: 'loyalty_points' }]);
          }}>Export</Button>
          <Button variant="contained" startIcon={<AddRounded />} onClick={() => setEdit(EMPTY)}>Add customer</Button>
        </>} />
      <Card>
        <Box sx={{ p: 2 }}>
          <TextField fullWidth placeholder="Search name, email or phone" value={search} onChange={(e) => { setSearch(e.target.value); setPagination((p) => ({ ...p, page: 0 })); }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> } }} />
        </Box>
        <DataGrid autoHeight rows={rows} columns={columns} rowCount={total} loading={loading} rowHeight={58}
          paginationMode="server" sortingMode="server" paginationModel={pagination} onPaginationModelChange={setPagination}
          sortModel={sort} onSortModelChange={(m) => setSort(m.length ? m : [{ field: 'name', sort: 'asc' }])}
          pageSizeOptions={[10, 25, 50, 100]} disableRowSelectionOnClick disableColumnMenu onRowClick={({ row }) => openView(row.id)}
          sx={{ border: 0, '& .MuiDataGrid-row': { cursor: 'pointer' }, '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', lineHeight: 1.43 } }} />
      </Card>

      <Dialog open={!!edit} onClose={() => setEdit(null)} maxWidth="sm" fullWidth>
        {edit && <>
          <DialogTitle>{edit.id ? 'Edit customer' : 'New customer'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ pt: 1 }}>
              {[['name', 'Full name', 12], ['email', 'Email', 6], ['phone', 'Phone', 6], ['address', 'Address', 8], ['country', 'Country', 4]].map(([k, label, w]) => (
                <Grid key={k} size={{ xs: 12, sm: w }}><TextField fullWidth label={label} value={edit[k] || ''} required={k === 'name'} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></Grid>
              ))}
              <Grid size={12}><TextField fullWidth multiline minRows={2} label="Notes" value={edit.notes || ''} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="contained" onClick={save} disabled={!edit.name?.trim()}>Save</Button></DialogActions>
        </>}
      </Dialog>

      <Dialog open={!!view} onClose={() => setView(null)} maxWidth="sm" fullWidth>
        {view && <>
          <DialogTitle>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>{view.name[0]}</Avatar>
              <Box><Typography variant="h6">{view.name}</Typography><Typography variant="body2" color="text.secondary">Customer since {fmt.date(view.created_at)}</Typography></Box>
            </Stack>
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mb: 2 }}>
              {[['Lifetime spend', fmt.money(view.total_spent)], ['Visits', view.visits], ['Points', fmt.number(view.loyalty_points)]].map(([l, v]) => (
                <Grid key={l} size={4}><Card sx={{ p: 1.5, textAlign: 'center' }}><Typography variant="caption" color="text.secondary">{l}</Typography><Typography variant="h6">{v}</Typography></Card></Grid>
              ))}
            </Grid>
            <Typography variant="body2">{[view.email, view.phone, view.address].filter(Boolean).join(' · ')}</Typography>
            {view.notes && <Typography variant="body2" color="text.secondary" sx={{ mt: 1, display: 'flex', gap: 0.75, alignItems: 'center' }}><StickyNote2Rounded fontSize="small" />{view.notes}</Typography>}
            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2">Recent purchases</Typography>
            <List dense>
              {view.sales.map((s) => (
                <ListItem key={s.id} secondaryAction={<Typography variant="body2" sx={{ fontWeight: 700 }}>{fmt.money(s.total)}</Typography>}>
                  <ListItemText primary={<>{s.invoice_no} <Chip size="small" variant="outlined" color={STATUS_COLORS[s.status]} label={s.status} sx={{ height: 18, fontSize: 10, ml: 1 }} /></>} secondary={fmt.dateTime(s.created_at)} />
                </ListItem>
              ))}
              {!view.sales.length && <Typography variant="body2" color="text.secondary">No purchases yet.</Typography>}
            </List>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            {can('manager') && <Tooltip title="Delete customer"><IconButton color="error" onClick={() => remove(view)}><DeleteOutlineRounded /></IconButton></Tooltip>}
            <Box sx={{ flex: 1 }} />
            <Button onClick={() => { setEdit(view); setView(null); }}>Edit</Button>
            <Button variant="contained" onClick={() => setView(null)}>Close</Button>
          </DialogActions>
        </>}
      </Dialog>
      {confirmDialog}
    </>
  );
}
