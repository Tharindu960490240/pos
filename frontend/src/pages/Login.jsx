import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert, Box, Button, Card, Chip, Divider, IconButton, InputAdornment, Stack, TextField, Typography,
} from '@mui/material';
import VisibilityRounded from '@mui/icons-material/VisibilityRounded';
import VisibilityOffRounded from '@mui/icons-material/VisibilityOffRounded';
import BoltRounded from '@mui/icons-material/BoltRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import InsightsRounded from '@mui/icons-material/InsightsRounded';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { BrandLogo, PoweredBy } from '../components/common';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import { useLoading } from '../components/ui/LoadingSpinner';

const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO_LOGINS !== 'false';
const DEMO = [
  ['Super Admin', 'superadmin@pos.demo'],
  ['Admin', 'admin@pos.demo'],
  ['Manager', 'manager@pos.demo'],
  ['Cashier', 'cashier@pos.demo'],
];

export default function Login() {
  const { login } = useAuth();
  const { settings } = useSettings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { enqueueSnackbar } = useSnackbar();
  const loading = useLoading();

  const submit = async (e, creds) => {
    e?.preventDefault();
    setBusy(true); setError('');
    try {
      const u = await loading.run(login(creds?.[0] ?? email, creds?.[1] ?? password), 'Signing in');
      enqueueSnackbar(`Welcome back, ${u.name.split(' ')[0]}!`, { variant: 'success' });
    } catch (err) { setError(err.message); enqueueSnackbar(err.message, { variant: 'error' }); }
    finally { setBusy(false); }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { md: '1.1fr 1fr' } }}>
      <Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', justifyContent: 'space-between', p: 6, color: '#fff', position: 'relative', overflow: 'hidden',
        background: `radial-gradient(1200px 600px at -10% -10%, ${settings.secondary_color}cc, transparent 60%), linear-gradient(135deg, ${settings.primary_color}, #0F172A)` }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <BrandLogo size={52} sx={{ bgcolor: '#fff', p: settings.logo ? 0.5 : 0 }} />
          <Typography variant="h5" sx={{ fontWeight: 800 }}>{settings.company_name}</Typography>
        </Stack>
        <Box sx={{ maxWidth: 520 }}>
          <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: -1, lineHeight: 1.1 }}>
            {settings.tagline || 'Sell faster. Know more.'}
          </Typography>
          <Typography sx={{ mt: 2, opacity: 0.8, fontSize: 18 }}>
            Checkout, inventory, customers and reports in one place, in your currency and time zone.
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 4, flexWrap: 'wrap', gap: 1 }}>
            {[[<BoltRounded key="b" />, 'Fast checkout'], [<InsightsRounded key="i" />, 'Live reports'], [<PublicRounded key="p" />, 'Any currency']].map(([icon, label]) => (
              <Chip key={label} icon={icon} label={label} sx={{ bgcolor: 'rgba(255,255,255,0.14)', color: '#fff', '& .MuiChip-icon': { color: '#fff' } }} />
            ))}
          </Stack>
        </Box>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="caption" sx={{ opacity: 0.6 }}>© {new Date().getFullYear()} {settings.company_name}</Typography>
          <PoweredBy dark />
        </Stack>
      </Box>

      <Box sx={{ display: 'grid', placeItems: 'center', p: { xs: 2, sm: 4 }, bgcolor: 'background.default' }}>
        <Card sx={{ width: '100%', maxWidth: 420, p: { xs: 3, sm: 4 } }}>
          <Stack spacing={1} sx={{ alignItems: 'center', mb: 3, display: { md: 'none' } }}>
            <BrandLogo size={56} />
            <Typography variant="h6">{settings.company_name}</Typography>
          </Stack>
          <Typography variant="h5">Welcome back</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>Sign in to open the register</Typography>
          <Box component="form" onSubmit={submit}>
            <Stack spacing={2}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField label="Email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus required size="medium" />
              <TextField label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} required size="medium"
                onChange={(e) => setPassword(e.target.value)}
                slotProps={{ input: { endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShow(!show)} edge="end" aria-label="toggle password">{show ? <VisibilityOffRounded /> : <VisibilityRounded />}</IconButton>
                  </InputAdornment>) } }} />
              <Box sx={{ textAlign: 'right', mt: -1 }}>
                <Button component={Link} to="/forgot-password" size="small">Forgot password?</Button>
              </Box>
              <Button type="submit" variant="contained" size="large" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
            </Stack>
          </Box>
          <PoweredBy sx={{ mt: 3, display: { md: 'none' } }} />
          {SHOW_DEMO && (
            <>
              <Divider sx={{ my: 3 }}><Typography variant="caption" color="text.secondary">Demo accounts · password Admin@123</Typography></Divider>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                {DEMO.map(([label, em]) => (
                  <Button key={em} variant="outlined" size="small" disabled={busy}
                    onClick={() => { setEmail(em); setPassword('Admin@123'); submit(null, [em, 'Admin@123']); }}>
                    {label}
                  </Button>
                ))}
              </Box>
            </>
          )}
        </Card>
      </Box>
    </Box>
  );
}
