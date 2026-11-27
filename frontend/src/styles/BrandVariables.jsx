import { useEffect } from 'react';
import { GlobalStyles } from '@mui/material';
import { alpha, darken, lighten, useTheme } from '@mui/material/styles';

/**
 * The AFC components (snackbar, spinner, side menu, header, dashboard cards) are styled with
 * CSS variables such as --brand-navy and --side-nav-bg. This sets the same variables from the
 * shop's own branding, so the ported styles work unchanged and follow whatever logo/colours
 * the super admin picks. "navy" = primary colour, "red" = accent colour.
 */
export default function BrandVariables() {
  const t = useTheme();
  const dark = t.palette.mode === 'dark';
  const primary = t.palette.primary.main;
  const accent = t.palette.secondary.main;
  const link = dark ? lighten(primary, 0.45) : primary;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const vars = {
    '--brand-navy': primary,
    '--brand-red': accent,
    '--link-color': link,
    '--link-hover-color': dark ? lighten(primary, 0.6) : darken(primary, 0.25),
    '--main-bg-color': t.palette.background.default,
    '--card-color': t.palette.background.paper,
    '--text-color': t.palette.text.primary,
    '--muted-color': alpha(t.palette.text.primary, 0.7),
    '--border-color': t.palette.divider,
    '--side-nav-bg': t.palette.background.paper,
    '--side-nav-text': t.palette.text.primary,
    '--side-nav-hover-bg': dark ? 'rgba(255,255,255,0.08)' : alpha(primary, 0.06),
    '--side-nav-active-bg': dark ? alpha(primary, 0.28) : alpha(primary, 0.12),
    '--side-nav-active-text': link,
    '--side-nav-box-shadow': dark ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.06)',
    '--header-bg': t.palette.background.paper,
    '--header-text': t.palette.text.primary,
    '--dropdown-bg': dark ? '#1c2336' : '#ffffff',
    '--dropdown-text': t.palette.text.primary,
    '--dropdown-hover-bg': dark ? 'rgba(255,255,255,0.08)' : alpha(primary, 0.06),
    '--dropdown-hover-text': link,
    '--dropdown-border': dark ? 'rgba(255,255,255,0.12)' : alpha(primary, 0.14),
    '--dropdown-box-shadow': dark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.15)',
  };

  return <GlobalStyles styles={{ ':root': vars, body: { background: t.palette.background.default } }} />;
}
