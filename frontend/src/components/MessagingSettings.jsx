// Company & branding → Email & SMS: shows whether email / SMS are set up, sends tests,
// and lists every invite, reset link and receipt the system sent (with a preview).
import { useCallback, useEffect, useState } from 'react';
import {
  Alert, AlertTitle, Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, Stack, TextField, Typography,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import EmailRounded from '@mui/icons-material/EmailRounded';
import SmsRounded from '@mui/icons-material/SmsRounded';
import SendRounded from '@mui/icons-material/SendRounded';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useFormat } from '../context/SettingsContext';
import { useSnackbar } from './ui/CustomSnackbar';
import { useLoading } from './ui/LoadingSpinner';
import { FEATURES } from '../const/product';

const KIND_LABELS = { invite: 'Staff invite', reset: 'Password reset', password_changed: 'Password changed', receipt: 'Receipt', test: 'Test' };
const STATUS = { sent: ['success', 'Sent'], failed: ['error', 'Failed'], preview: ['warning', 'Not sent (preview)'] };

export default function MessagingSettings() {
  const { user } = useAuth();
  const fmt = useFormat();
  const { enqueueSnackbar } = useSnackbar();
  const loading = useLoading();
  const [data, setData] = useState(null);
  const [phone, setPhone] = useState('');
  const [preview, setPreview] = useState(null);

  const load = useCallback(() => api.get('/settings/messaging').then(setData).catch((e) => enqueueSnackbar(e.message, { variant: 'error' })), [enqueueSnackbar]);
  useEffect(() => { load(); }, [load]);

  const test = async (channel) => {
    try {
      const r = await loading.run(api.post('/settings/messaging/test', channel === 'sms' ? { channel, to: phone } : { channel }), 'Sending test');
      enqueueSnackbar(r.status === 'sent' ? `Test sent${r.to && channel === 'sms' ? ` to ${r.to}` : ''}. Check your inbox / phone.` : r.status === 'preview'
        ? 'Not set up yet: the message was saved as a preview below.' : `Failed: ${r.error}`,
      { variant: r.status === 'sent' ? 'success' : r.status === 'preview' ? 'warning' : 'error' });
      load();
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  const open = async (row) => {
    try { setPreview({ ...row, ...(await api.get(`/settings/messaging/${row.id}/preview`)) }); }
    catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  if (!data) return null;
  const columns = [
    { field: 'created_at', headerName: 'When', minWidth: 160, valueFormatter: (v) => fmt.dateTime(v) },
    { field: 'channel', headerName: '', width: 50, renderCell: ({ value }) => (value === 'email' ? <EmailRounded fontSize="small" /> : <SmsRounded fontSize="small" />) },
    { field: 'kind', headerName: 'Type', minWidth: 130, valueFormatter: (v) => KIND_LABELS[v] || v },
    { field: 'recipient', headerName: 'To', flex: 1, minWidth: 180 },
    { field: 'status', headerName: 'Status', minWidth: 150, renderCell: ({ value, row }) => (
      <Chip size="small" variant="outlined" color={STATUS[value]?.[0]} label={STATUS[value]?.[1] || value} title={row.error || ''} />) },
  ];

  return (
    <Stack spacing={2.5}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}><CardContent>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
              <EmailRounded color="primary" /><Typography variant="h6">Email</Typography>
              <Chip size="small" color={data.email.configured ? 'success' : 'warning'} label={data.email.configured ? 'Connected' : 'Not set up'} />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {data.email.configured ? <>Sending as <b>{data.email.from}</b>. Used for staff invites, password resets and e-receipts.</>
                : 'Staff invites, password resets and e-receipts are saved as previews until email is set up.'}
            </Typography>
            <Button variant="outlined" startIcon={<SendRounded />} onClick={() => test('email')}>Send test to {user.email}</Button>
          </CardContent></Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}><CardContent>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
              <SmsRounded color="primary" /><Typography variant="h6">SMS</Typography>
              {FEATURES.sms
                ? <Chip size="small" color={data.sms.configured ? 'success' : 'warning'} label={data.sms.configured ? `Connected (${data.sms.provider})` : 'Not set up'} />
                : <Chip size="small" label="Coming soon" />}
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Sends a short receipt text with a link to the full receipt. Numbers can be typed the local way; they're converted to international format using the shop's country.</Typography>
            <Stack direction="row" spacing={1}>
              <TextField size="small" label="Your mobile number" placeholder="0415 909 858" value={phone} onChange={(e) => setPhone(e.target.value)} sx={{ flex: 1 }} disabled={!FEATURES.sms} />
              <Button variant="outlined" startIcon={<SendRounded />} disabled={!FEATURES.sms || !phone} onClick={() => test('sms')}>Test</Button>
            </Stack>
          </CardContent></Card>
        </Grid>
      </Grid>

      {(!data.email.configured || (FEATURES.sms && !data.sms.configured)) && (
        <Alert severity="info">
          <AlertTitle>How to connect</AlertTitle>
          These are set on the <b>backend</b> (Vercel → your API project → Settings → Environment Variables), then redeploy:
          <Box component="pre" sx={{ m: 0, mt: 1, p: 1.5, borderRadius: 1, bgcolor: 'action.hover', fontSize: 12, overflowX: 'auto' }}>{`# Email – any SMTP (Gmail app password, Microsoft 365, SendGrid, Brevo, Mailgun, SES…)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@yourshop.com
SMTP_PASS=your-app-password
MAIL_FROM="Your Shop <you@yourshop.com>"
APP_URL=https://your-pos.vercel.app     # links in emails open this site
${FEATURES.sms ? `
# SMS – Twilio …
TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxx
TWILIO_FROM=+15551234567
# … or any local SMS gateway that accepts a JSON POST { to, message, from }
SMS_WEBHOOK_URL=https://your-sms-gateway/send
SMS_WEBHOOK_TOKEN=optional-bearer-token` : ''}`}</Box>
        </Alert>
      )}

      <Box>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>Sent messages</Typography>
        <Card>
          <DataGrid autoHeight rows={data.log} columns={columns} rowHeight={48} disableColumnMenu disableRowSelectionOnClick
            onRowClick={({ row }) => open(row)} initialState={{ pagination: { paginationModel: { pageSize: 10 } } }} pageSizeOptions={[10, 25, 100]}
            localeText={{ noRowsLabel: 'Nothing sent yet' }} sx={{ border: 0, '& .MuiDataGrid-row': { cursor: 'pointer' } }} />
        </Card>
      </Box>

      <Dialog open={!!preview} onClose={() => setPreview(null)} maxWidth="md" fullWidth>
        {preview && <>
          <DialogTitle>{preview.subject || 'SMS'} <Typography variant="body2" color="text.secondary">To {preview.recipient} · {fmt.dateTime(preview.created_at)}</Typography></DialogTitle>
          <DialogContent>
            {preview.error && <Alert severity="error" sx={{ mb: 2 }}>{preview.error}</Alert>}
            {preview.channel === 'email'
              ? <Box component="iframe" title="Email preview" srcDoc={preview.body} sandbox="" sx={{ width: '100%', height: '65vh', border: 1, borderColor: 'divider', borderRadius: 2, bgcolor: '#fff' }} />
              : <Box sx={{ p: 2, borderRadius: 3, bgcolor: 'action.hover', maxWidth: 360, whiteSpace: 'pre-wrap' }}>{preview.body}</Box>}
          </DialogContent>
          <DialogActions><Button onClick={() => setPreview(null)}>Close</Button></DialogActions>
        </>}
      </Dialog>
    </Stack>
  );
}
