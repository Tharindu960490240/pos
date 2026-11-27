import { useEffect, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, IconButton, MenuItem,
  Stack, Switch, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import AddRounded from '@mui/icons-material/AddRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import ForwardToInboxRounded from '@mui/icons-material/ForwardToInboxRounded';
import LockResetRounded from '@mui/icons-material/LockResetRounded';
import { api } from '../api/client';
import { ROLE_LABELS, useAuth } from '../context/AuthContext';
import { useFormat } from '../context/SettingsContext';
import { PageHeader, useConfirm } from '../components/common';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import { useLoading } from '../components/ui/LoadingSpinner';
import PasswordStrength, { isValidPassword } from '../components/ui/PasswordStrength';
import PasswordField from '../components/ui/PasswordField';

const ROLE_COLORS = { super_admin: 'secondary', admin: 'primary', manager: 'info', cashier: 'default' };
const ROLE_HELP = {
  super_admin: 'Full access, plus company branding, shop type and email/SMS settings.',
  admin: 'Full access: staff, products, stock, customers, all sales, refunds and reports.',
  manager: 'Products, stock, customers, refunds and reports. Cannot manage staff.',
  cashier: 'Sales only: use the till, see and resend their own receipts, change their own password.',
};

/** Tell the admin what happened to the email (sent, or saved as a preview because email isn't set up yet). */
function useEmailResult() {
  const { enqueueSnackbar } = useSnackbar();
  return (msg, sentText) => {
    if (!msg) return;
    if (msg.status === 'sent') enqueueSnackbar(sentText, { variant: 'success' });
    else if (msg.status === 'preview') enqueueSnackbar('Email isn\'t set up yet, so nothing was sent. Open Company & branding → Email & SMS to see the message and set up email.', { variant: 'warning', autoHideDuration: 8000 });
    else enqueueSnackbar(`The email could not be sent: ${msg.error}`, { variant: 'error' });
  };
}

export default function Users() {
  const fmt = useFormat();
  const { user: me } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const emailResult = useEmailResult();
  const [confirm, confirmDialog] = useConfirm();
  const loading = useLoading();
  const [rows, setRows] = useState([]);
  const [edit, setEdit] = useState(null);
  const load = () => api.get('/users').then(setRows);
  useEffect(() => { load(); }, []);

  const assignable = Object.keys(ROLE_LABELS).filter((r) => me.role === 'super_admin' || ['manager', 'cashier'].includes(r));
  const isNew = edit && !edit.id;
  const passwordOk = edit && (edit.mode === 'invite' && isNew ? true : !edit.password ? !isNew : isValidPassword(edit.password));

  const save = async () => {
    try {
      const body = { name: edit.name, email: edit.email, role: edit.role, active: edit.active };
      if (isNew) {
        if (edit.mode === 'password') { body.password = edit.password; body.sendInvite = edit.alsoEmail; }
        else body.sendInvite = true;
        const created = await loading.run(api.post('/users', body), 'Creating account');
        if (created.message) emailResult(created.message, `Invitation sent to ${created.email}`);
        else enqueueSnackbar(`${created.name} can sign in now`, { variant: 'success' });
      } else {
        if (edit.password) body.password = edit.password;
        await loading.run(api.put(`/users/${edit.id}`, body), 'Saving');
        enqueueSnackbar('Staff member saved', { variant: 'success' });
      }
      setEdit(null); load();
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  const sendReset = async (u) => {
    const invite = !u.password_set;
    if (!(await confirm({ title: invite ? `Resend invitation to ${u.name}?` : `Email ${u.name} a password reset link?`,
      message: invite ? `A new link to set their password goes to ${u.email}. Old links stop working.`
        : `A reset link goes to ${u.email}. It works once and expires in 60 minutes. Their current password keeps working until they change it.`,
      confirmText: 'Send email', color: 'primary' }))) return;
    try {
      const r = await loading.run(api.post(`/users/${u.id}/send-reset`), 'Sending email');
      emailResult(r.message, invite ? `Invitation sent to ${u.email}` : `Reset link sent to ${u.email}`);
      load();
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  const remove = async () => {
    if (!(await confirm({ title: `Remove ${edit.name}?`, message: 'Staff with sales history are disabled instead of deleted.' }))) return;
    try { const r = await loading.run(api.del(`/users/${edit.id}`)); enqueueSnackbar(r.disabled ? 'User disabled' : 'User deleted'); setEdit(null); load(); }
    catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  const canManage = (row) => me.role === 'super_admin' || ['manager', 'cashier'].includes(row.role);

  const columns = [
    { field: 'name', headerName: 'Name', flex: 1.2, minWidth: 220, renderCell: ({ row }) => (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', height: '100%' }}>
        <Avatar sx={{ width: 34, height: 34, bgcolor: `${ROLE_COLORS[row.role] === 'default' ? 'grey' : ROLE_COLORS[row.role]}.main`, fontSize: 14 }}>{row.name[0]}</Avatar>
        <Box><Typography variant="body2" sx={{ fontWeight: 600 }}>{row.name}{row.id === me.id && ' (you)'}</Typography><Typography variant="caption" color="text.secondary">{row.email}</Typography></Box>
      </Stack>) },
    { field: 'role', headerName: 'Role', minWidth: 140, renderCell: ({ value }) => <Chip size="small" color={ROLE_COLORS[value]} label={ROLE_LABELS[value]} /> },
    { field: 'active', headerName: 'Status', minWidth: 140, renderCell: ({ row }) => !row.active
      ? <Chip size="small" variant="outlined" label="Disabled" />
      : !row.password_set ? <Chip size="small" variant="outlined" color="warning" label="Invite pending" />
        : <Chip size="small" variant="outlined" color="success" label="Active" /> },
    { field: 'sales_count', headerName: 'Sales', type: 'number', minWidth: 90 },
    { field: 'sales_total', headerName: 'Revenue', type: 'number', minWidth: 130, valueFormatter: (v) => fmt.money(v) },
    { field: 'last_login_at', headerName: 'Last login', minWidth: 170, valueFormatter: (v) => fmt.dateTime(v) },
    { field: 'actions', headerName: '', width: 100, sortable: false, align: 'right', renderCell: ({ row }) => canManage(row) && (
      <Stack direction="row" sx={{ alignItems: 'center', height: '100%' }}>
        {row.id !== me.id && row.active && (
          <Tooltip title={row.password_set ? 'Email a password reset link' : 'Resend invitation'}>
            <IconButton size="small" onClick={() => sendReset(row)}>{row.password_set ? <LockResetRounded fontSize="small" /> : <ForwardToInboxRounded fontSize="small" />}</IconButton>
          </Tooltip>
        )}
        <Tooltip title="Edit"><IconButton size="small" onClick={() => setEdit({ ...row, password: '' })}><EditRounded fontSize="small" /></IconButton></Tooltip>
      </Stack>) },
  ];

  return (
    <>
      <PageHeader title="Staff & roles" subtitle="Add staff, choose what they can do, and reset passwords"
        actions={<Button variant="contained" startIcon={<AddRounded />}
          onClick={() => setEdit({ name: '', email: '', password: '', role: 'cashier', active: true, mode: 'invite', alsoEmail: true })}>Add staff</Button>} />
      <Card><DataGrid autoHeight rows={rows} columns={columns} rowHeight={58} disableRowSelectionOnClick disableColumnMenu hideFooter
        sx={{ border: 0, '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', lineHeight: 1.43 } }} /></Card>

      <Dialog open={!!edit} onClose={() => setEdit(null)} maxWidth="sm" fullWidth>
        {edit && <>
          <DialogTitle>{isNew ? 'New staff member' : `Edit ${edit.name}`}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField label="Full name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} autoFocus />
              <TextField label="Email" type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} helperText="They sign in with this email. Invites and reset links go here." />
              <TextField select label="Role" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })} helperText={ROLE_HELP[edit.role]} disabled={edit.id === me.id}>
                {assignable.map((r) => <MenuItem key={r} value={r}>{ROLE_LABELS[r]}</MenuItem>)}
                {!assignable.includes(edit.role) && <MenuItem value={edit.role} disabled>{ROLE_LABELS[edit.role]}</MenuItem>}
              </TextField>

              <Divider />
              {isNew ? (
                <>
                  <ToggleButtonGroup fullWidth exclusive size="small" value={edit.mode} onChange={(_, v) => v && setEdit({ ...edit, mode: v })}>
                    <ToggleButton value="invite"><ForwardToInboxRounded fontSize="small" sx={{ mr: 1 }} />Email an invite</ToggleButton>
                    <ToggleButton value="password"><LockResetRounded fontSize="small" sx={{ mr: 1 }} />Set a password now</ToggleButton>
                  </ToggleButtonGroup>
                  {edit.mode === 'invite' ? (
                    <Alert severity="info">They get a branded welcome email with a link to choose their own password (valid for 72 hours). You never see their password.</Alert>
                  ) : (
                    <>
                      <PasswordField label="Password" autoComplete="new-password" value={edit.password}
                        onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
                      <PasswordStrength value={edit.password} sx={{ mt: -1 }} />
                      <FormControlLabel control={<Switch checked={edit.alsoEmail} onChange={(e) => setEdit({ ...edit, alsoEmail: e.target.checked })} />}
                        label="Also email a welcome message (they can change the password from the link)" />
                    </>
                  )}
                </>
              ) : (
                <>
                  <Typography variant="subtitle2">Password</Typography>
                  {edit.id !== me.id && (
                    <Button variant="outlined" startIcon={edit.password_set ? <LockResetRounded /> : <ForwardToInboxRounded />} onClick={() => sendReset(edit)} sx={{ alignSelf: 'flex-start' }}>
                      {edit.password_set ? 'Email a password reset link' : 'Resend invitation'}
                    </Button>
                  )}
                  <PasswordField label="Or type a new password (leave blank to keep the current one)" autoComplete="new-password" value={edit.password}
                    onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
                  {edit.password && <PasswordStrength value={edit.password} sx={{ mt: -1 }} />}
                  {edit.id !== me.id && <FormControlLabel control={<Switch checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} />} label="Active (can sign in)" />}
                </>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            {!isNew && edit.id !== me.id && <Button color="error" onClick={remove}>Remove</Button>}
            <Box sx={{ flex: 1 }} />
            <Button onClick={() => setEdit(null)}>Cancel</Button>
            <Button variant="contained" onClick={save} disabled={!edit.name || !/^\S+@\S+\.\S+$/.test(edit.email) || !passwordOk}>
              {isNew ? (edit.mode === 'invite' ? 'Create & send invite' : 'Create account') : 'Save'}
            </Button>
          </DialogActions>
        </>}
      </Dialog>
      {confirmDialog}
    </>
  );
}
