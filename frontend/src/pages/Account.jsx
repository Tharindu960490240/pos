// My profile and Change password, as separate pages like the AFC portal (/account/profile, /account/password).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Card, CardContent, Chip, Grid, Stack, TextField, Typography } from '@mui/material';
import ArrowBack from '@mui/icons-material/ArrowBack';
import { api } from '../api/client';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { useFormat } from '../context/SettingsContext';
import { PageHeader } from '../components/common';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import { useLoading } from '../components/ui/LoadingSpinner';
import PasswordStrength, { PASSWORD_HINT, isValidPassword } from '../components/ui/PasswordStrength';
import PasswordField from '../components/ui/PasswordField';

const Back = () => <Button component={Link} to="/home" startIcon={<ArrowBack />}>Back to dashboard</Button>;

export function MyProfile() {
  const { user, setUser } = useAuth();
  const fmt = useFormat();
  const { enqueueSnackbar } = useSnackbar();
  const loading = useLoading();
  const [form, setForm] = useState({ name: user.name, email: user.email });
  const [errors, setErrors] = useState({});

  const submit = async (e) => {
    e.preventDefault();
    const problems = {};
    if (!form.name.trim()) problems.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) problems.email = 'Enter a valid email address';
    if (Object.keys(problems).length) return setErrors(problems);
    try {
      const updated = await loading.run(api.put('/auth/me', form), 'Saving');
      setUser(updated);
      enqueueSnackbar('Your profile has been updated', { variant: 'success' });
    } catch (err) { enqueueSnackbar(err.message, { variant: 'error' }); }
  };

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  return (
    <Box sx={{ maxWidth: 760, mx: 'auto' }}>
      <PageHeader title="My profile" subtitle="Your details on receipts and in reports" actions={<Back />} />
      <Card>
        <CardContent component="form" onSubmit={submit} sx={{ p: 3 }}>
          <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap', gap: 1 }}>
            <Chip color="primary" label={ROLE_LABELS[user.role]} />
            <Chip variant="outlined" label={`Member since ${fmt.date(user.created_at)}`} />
            {user.last_login_at && <Chip variant="outlined" label={`Last sign in ${fmt.dateTime(user.last_login_at)}`} />}
          </Stack>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Full name" value={form.name} onChange={set('name')} error={!!errors.name} helperText={errors.name} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Email" type="email" value={form.email} onChange={set('email')} error={!!errors.email} helperText={errors.email || 'You sign in with this email'} /></Grid>
          </Grid>
          <Stack direction="row" spacing={1} sx={{ mt: 3, justifyContent: 'flex-end' }}>
            <Button component={Link} to="/account/password">Change password</Button>
            <Button type="submit" variant="contained">Save changes</Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}

const EMPTY = { current: '', next: '', confirm: '' };

export function ChangePassword() {
  const { enqueueSnackbar } = useSnackbar();
  const loading = useLoading();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  const set = (key) => (e) => { setForm({ ...form, [key]: e.target.value }); setErrors({ ...errors, [key]: undefined }); };

  const submit = async (e) => {
    e.preventDefault();
    const problems = {};
    if (!form.current) problems.current = 'Enter your current password';
    if (!isValidPassword(form.next)) problems.next = PASSWORD_HINT;
    else if (form.next === form.current) problems.next = 'Choose a password you have not used before';
    if (form.confirm !== form.next) problems.confirm = 'The passwords do not match';
    if (Object.keys(problems).length) return setErrors(problems);

    try {
      await loading.run(api.put('/auth/password', { currentPassword: form.current, newPassword: form.next }), 'Updating password');
      setForm(EMPTY);
      enqueueSnackbar('Your password has been changed', { variant: 'success' });
    } catch (err) {
      if (/current password/i.test(err.message)) setErrors({ current: err.message });
      enqueueSnackbar(err.message, { variant: 'error' });
    }
  };

  return (
    <Box sx={{ maxWidth: 760, mx: 'auto' }}>
      <PageHeader title="Change password" subtitle="Use a password you don't use anywhere else" actions={<Back />} />
      <Card>
        <CardContent component="form" onSubmit={submit} sx={{ p: 3 }} noValidate>
          <Stack spacing={2.5}>
            <PasswordField id="current" label="Current password" autoComplete="current-password" value={form.current} onChange={set('current')} error={errors.current} />
            <PasswordField id="next" label="New password" autoComplete="new-password" value={form.next} onChange={set('next')} error={errors.next} />
            <PasswordStrength value={form.next} />
            <PasswordField id="confirm" label="Confirm new password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
            <Typography variant="body2" color="text.secondary">You stay signed in on this device after changing your password.</Typography>
            <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
              <Button type="submit" variant="contained" size="large">Update password</Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
