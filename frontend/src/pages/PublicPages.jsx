// Pages that work without signing in: forgot password, reset / set password (from the email link),
// and the online receipt customers open from their email or SMS.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, Card, Stack, TextField, Typography } from '@mui/material';
import ArrowBack from '@mui/icons-material/ArrowBack';
import MarkEmailReadRounded from '@mui/icons-material/MarkEmailReadRounded';
import PrintRounded from '@mui/icons-material/PrintRounded';
import { api } from '../api/client';
import { useSettings, SettingsPreviewProvider } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { BrandLogo, PoweredBy } from '../components/common';
import { Receipt, printNow } from '../components/Receipt';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import { InlineSpinner, useLoading } from '../components/ui/LoadingSpinner';
import PasswordStrength, { PASSWORD_HINT, isValidPassword } from '../components/ui/PasswordStrength';
import PasswordField from '../components/ui/PasswordField';

function AuthCard({ children }) {
  const { settings } = useSettings();
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, bgcolor: 'background.default',
      backgroundImage: `radial-gradient(900px 500px at 0% 0%, ${settings.primary_color}22, transparent 60%), radial-gradient(800px 500px at 100% 100%, ${settings.secondary_color}22, transparent 60%)` }}>
      <Card sx={{ width: '100%', maxWidth: 460, p: { xs: 3, sm: 4 } }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 3 }}>
          <BrandLogo size={44} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>{settings.company_name}</Typography>
        </Stack>
        {children}
        <PoweredBy sx={{ mt: 4 }} />
      </Card>
    </Box>
  );
}

export function ForgotPassword() {
  const loading = useLoading();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter the email you sign in with');
    try { await loading.run(api.post('/auth/forgot', { email }), 'Sending link'); setSent(true); }
    catch (err) { setError(err.message); }
  };

  return (
    <AuthCard>
      {sent ? (
        <Stack spacing={2} sx={{ textAlign: 'center', alignItems: 'center' }}>
          <MarkEmailReadRounded color="success" sx={{ fontSize: 64 }} />
          <Typography variant="h5">Check your email</Typography>
          <Typography color="text.secondary">If <b>{email}</b> has an account, we've sent a link to reset the password. It expires in 60 minutes.</Typography>
          <Typography variant="body2" color="text.secondary">No email? Check spam, or ask your admin to send a reset link from Staff & roles.</Typography>
          <Button component={Link} to="/" startIcon={<ArrowBack />}>Back to sign in</Button>
        </Stack>
      ) : (
        <Box component="form" onSubmit={submit} noValidate>
          <Typography variant="h5">Forgot your password?</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>Enter your email and we'll send you a link to choose a new one.</Typography>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField autoFocus size="medium" type="email" label="Email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} />
            <Button type="submit" variant="contained" size="large">Send reset link</Button>
            <Button component={Link} to="/" startIcon={<ArrowBack />}>Back to sign in</Button>
          </Stack>
        </Box>
      )}
    </AuthCard>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const welcome = params.get('welcome') === '1';
  const navigate = useNavigate();
  const { user, logout, login } = useAuth();
  const loading = useLoading();
  const { enqueueSnackbar } = useSnackbar();
  const [info, setInfo] = useState(null);
  const [linkError, setLinkError] = useState('');
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api.get(`/auth/reset/${encodeURIComponent(token || 'x')}`).then(setInfo).catch((e) => setLinkError(e.message));
  }, [token]);

  const submit = async (e) => {
    e.preventDefault();
    const problems = {};
    if (!isValidPassword(form.password)) problems.password = PASSWORD_HINT;
    if (form.confirm !== form.password) problems.confirm = 'The passwords do not match';
    if (Object.keys(problems).length) return setErrors(problems);
    try {
      await loading.run(async () => {
        const r = await api.post('/auth/reset', { token, password: form.password });
        if (user) logout();
        await login(r.email, form.password); // sign straight in with the new password
      }, 'Saving password');
      enqueueSnackbar(info.purpose === 'invite' ? `Welcome aboard, ${info.name.split(' ')[0]}!` : 'Password changed. You are signed in.', { variant: 'success' });
      navigate('/home', { replace: true });
    } catch (err) { enqueueSnackbar(err.message, { variant: 'error' }); setErrors({ password: err.message }); }
  };

  if (!info && !linkError) return <InlineSpinner minHeight="100vh" />;
  return (
    <AuthCard>
      {linkError ? (
        <Stack spacing={2}>
          <Typography variant="h5">This link can't be used</Typography>
          <Alert severity="warning">{linkError}</Alert>
          <Button component={Link} to="/forgot-password" variant="contained">Send me a new link</Button>
          <Button component={Link} to="/" startIcon={<ArrowBack />}>Back to sign in</Button>
        </Stack>
      ) : (
        <Box component="form" onSubmit={submit} noValidate>
          <Typography variant="h5">{info.purpose === 'invite' || welcome ? `Welcome, ${info.name.split(' ')[0]}!` : 'Choose a new password'}</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {info.purpose === 'invite' ? 'Set a password to activate your account.' : 'Pick something you don\'t use anywhere else.'} You'll sign in as <b>{info.email}</b>.
          </Typography>
          <Stack spacing={2}>
            <PasswordField autoFocus label="New password" autoComplete="new-password" value={form.password} error={errors.password}
              onChange={(e) => { setForm({ ...form, password: e.target.value }); setErrors({}); }} />
            <PasswordStrength value={form.password} />
            <PasswordField label="Confirm password" autoComplete="new-password" value={form.confirm} error={errors.confirm}
              onChange={(e) => { setForm({ ...form, confirm: e.target.value }); setErrors({}); }} />
            <Button type="submit" variant="contained" size="large">{info.purpose === 'invite' ? 'Activate my account' : 'Save new password'}</Button>
          </Stack>
        </Box>
      )}
    </AuthCard>
  );
}

/** /r/:token – the receipt link from the email or SMS. Uses the shop's branding from the receipt itself. */
export function PublicReceipt() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/public/receipts/${encodeURIComponent(token)}`).then(setData).catch((e) => setError(e.message)); }, [token]);

  if (error) return <AuthCard><Alert severity="warning">This receipt link isn't valid. Please check the link or contact the shop.</Alert></AuthCard>;
  if (!data) return <InlineSpinner minHeight="100vh" text="Loading receipt" />;
  return (
    <SettingsPreviewProvider settings={data.settings}>
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4, px: 2 }}>
        <Box sx={{ maxWidth: data.settings.receipt_paper === 'A4' ? 700 : 400, mx: 'auto', boxShadow: 6, borderRadius: 2 }}>
          <Receipt sale={data.sale} settingsOverride={data.settings} />
        </Box>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', mt: 3, displayPrint: 'none' }}>
          <Button variant="contained" startIcon={<PrintRounded />} onClick={printNow}>Print or save as PDF</Button>
        </Stack>
        <PoweredBy sx={{ mt: 3, displayPrint: 'none' }} />
      </Box>
    </SettingsPreviewProvider>
  );
}
