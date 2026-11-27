import { alpha, createTheme } from '@mui/material/styles';

export function makeTheme({ primary = '#4F46E5', secondary = '#14B8A6', mode = 'light' } = {}) {
  const dark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: { main: primary },
      secondary: { main: secondary },
      success: { main: '#16A34A' },
      warning: { main: '#F59E0B' },
      error: { main: '#E11D48' },
      background: dark
        ? { default: '#0B1020', paper: '#121A2E' }
        : { default: '#F4F6FB', paper: '#FFFFFF' },
      divider: dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.08)',
      text: dark ? { primary: '#E2E8F0', secondary: '#94A3B8' } : { primary: '#0F172A', secondary: '#64748B' },
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif',
      h4: { fontWeight: 800, letterSpacing: -0.5 },
      h5: { fontWeight: 700, letterSpacing: -0.3 },
      h6: { fontWeight: 700 },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
      overline: { fontWeight: 700, letterSpacing: 1 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { WebkitFontSmoothing: 'antialiased' },
          '*::-webkit-scrollbar': { width: 8, height: 8 },
          '*::-webkit-scrollbar-thumb': { background: dark ? '#334155' : '#CBD5E1', borderRadius: 8 },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: { backgroundImage: 'none' },
          outlined: { borderColor: dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.08)' },
        },
      },
      MuiCard: {
        defaultProps: { variant: 'outlined' },
        styleOverrides: { root: { borderRadius: 16 } },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { borderRadius: 10, paddingInline: 16 }, sizeLarge: { paddingBlock: 12 } },
      },
      MuiTextField: { defaultProps: { size: 'small' } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: 18 } } },
      MuiTooltip: { defaultProps: { arrow: true } },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            marginInline: 8,
            '&.Mui-selected': {
              backgroundColor: alpha(primary, dark ? 0.22 : 0.1),
              color: dark ? '#fff' : primary,
              '& .MuiListItemIcon-root': { color: 'inherit' },
              '&:hover': { backgroundColor: alpha(primary, dark ? 0.28 : 0.14) },
            },
          },
        },
      },
    },
  });
}
