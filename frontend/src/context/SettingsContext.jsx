import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { api } from '../api/client';
import { makeTheme } from '../theme';
import { useAuth } from './AuthContext';
import { currencyDecimals } from '../utils/pricing';
import BrandVariables from '../styles/BrandVariables';
import { PRODUCT } from '../const/product';

const SettingsContext = createContext(null);
const MODE_KEY = 'pos_color_mode';

const DEFAULTS = {
  company_name: PRODUCT.name, primary_color: '#1D3A8A', secondary_color: '#10B981', theme_mode: 'dark',
  currency: 'USD', locale: 'en-US', timezone: 'UTC', tax_inclusive: false,
};

function makeFormatters(s) {
  const locale = s.locale || 'en-US';
  const tz = s.timezone || 'UTC';
  const safe = (make, fallback) => { try { return make(); } catch { return fallback(); } };
  const moneyFmt = safe(() => new Intl.NumberFormat(locale, { style: 'currency', currency: s.currency }),
    () => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }));
  const compactFmt = safe(() => new Intl.NumberFormat(locale, { style: 'currency', currency: s.currency, notation: 'compact', maximumFractionDigits: 1 }),
    () => moneyFmt);
  const numFmt = safe(() => new Intl.NumberFormat(locale), () => new Intl.NumberFormat('en-US'));
  const dt = (opts) => safe(() => new Intl.DateTimeFormat(locale, { timeZone: tz, ...opts }), () => new Intl.DateTimeFormat('en-US', opts));
  const dateFmt = dt({ dateStyle: 'medium' });
  const dateTimeFmt = dt({ dateStyle: 'medium', timeStyle: 'short' });
  const timeFmt = dt({ timeStyle: 'short' });
  const shortDay = safe(() => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' }), () => dateFmt);
  const symbol = moneyFmt.formatToParts(0).find((p) => p.type === 'currency')?.value || s.currency;

  return {
    money: (v) => moneyFmt.format(Number(v) || 0),
    compactMoney: (v) => compactFmt.format(Number(v) || 0),
    number: (v) => numFmt.format(Number(v) || 0),
    date: (v) => (v ? dateFmt.format(new Date(v)) : '—'),
    dateTime: (v) => (v ? dateTimeFmt.format(new Date(v)) : '—'),
    time: (v) => (v ? timeFmt.format(new Date(v)) : '—'),
    // For plain 'YYYY-MM-DD' strings from reports (already in the shop's time zone).
    day: (ymd) => shortDay.format(new Date(`${ymd}T00:00:00Z`)),
    currencySymbol: symbol,
    decimals: currencyDecimals(s.currency),
  };
}

export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState(() => { try { return localStorage.getItem(MODE_KEY); } catch { return null; } });

  const refresh = useCallback(async () => {
    try {
      const s = user ? await api.get('/settings') : await api.get('/settings/public');
      setSettings((prev) => ({ ...prev, ...s }));
    } catch { /* keep defaults – the login page will show the connection error */ }
    setLoaded(true);
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  // Reflect branding in the browser tab.
  useEffect(() => {
    // The browser tab always carries the T&S POS icon; the title shows the shop's name.
    document.title = settings.company_name && settings.company_name !== PRODUCT.name ? `${settings.company_name} · ${PRODUCT.name}` : PRODUCT.name;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.primary_color);
    document.documentElement.lang = (settings.locale || 'en').split('-')[0];
  }, [settings.company_name, settings.primary_color, settings.locale]);

  const effectiveMode = mode || settings.theme_mode || 'dark';
  const toggleMode = useCallback(() => {
    const next = effectiveMode === 'dark' ? 'light' : 'dark';
    setMode(next);
    try { localStorage.setItem(MODE_KEY, next); } catch { /* ignore */ }
  }, [effectiveMode]);

  const theme = useMemo(() => makeTheme({ primary: settings.primary_color, secondary: settings.secondary_color, mode: effectiveMode }),
    [settings.primary_color, settings.secondary_color, effectiveMode]);
  const fmt = useMemo(() => makeFormatters(settings), [settings]);

  const save = useCallback(async (patch) => {
    const s = await api.put('/settings', patch);
    setSettings((prev) => ({ ...prev, ...s }));
    return s;
  }, []);

  const value = useMemo(() => ({ settings, loaded, refresh, save, fmt, mode: effectiveMode, toggleMode }),
    [settings, loaded, refresh, save, fmt, effectiveMode, toggleMode]);

  return (
    <SettingsContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrandVariables />
        {children}
      </ThemeProvider>
    </SettingsContext.Provider>
  );
}

/** Overrides settings for a subtree – used for live previews of unsaved branding. */
export function SettingsPreviewProvider({ settings, children }) {
  const parent = useContext(SettingsContext);
  const value = useMemo(() => {
    const merged = { ...parent.settings, ...settings };
    return { ...parent, settings: merged, fmt: makeFormatters(merged) };
  }, [parent, settings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
export const useFormat = () => useContext(SettingsContext).fmt;
