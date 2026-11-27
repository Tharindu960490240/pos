// Ported from the AFC portal (src/components/screens/LoadingSpinner.js).
// Same props: <LoadingSpinner open={loading} />  — a blocking, blurred modal with the brand mark.
// The AFC icon is replaced by the shop's own logo (or its initials) so it stays white-label.
// Also exported: <InlineSpinner /> for page sections, and a provider with useLoading():
//   const loading = useLoading();  await loading.run(api.post(...));   // shows the spinner meanwhile
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Modal from '@mui/material/Modal';
import Fade from '@mui/material/Fade';
import { useSettings } from '../../context/SettingsContext';
import { PRODUCT } from '../../const/product';

import '../../styles/loadingSpinner.css';

function Mark() {
  const { settings } = useSettings();
  const initials = (settings.company_name || 'POS').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="afc-loader">
      <span className="afc-loader-glow" />
      <span className="afc-loader-ring" />
      <span className="afc-loader-ring afc-loader-ring-slow" />
      {settings.logo
        ? <img className="afc-loader-icon" src={settings.logo} alt="" />
        : settings.company_name && settings.company_name !== PRODUCT.name
          ? <span className="afc-loader-initials">{initials}</span>
          : <img className="afc-loader-icon" src={PRODUCT.icon} alt="" />}
    </div>
  );
}

function Label({ text = 'Loading' }) {
  return (
    <p className="loading-text">
      {text}
      <span className="loading-dots" aria-hidden="true"><i /><i /><i /></span>
    </p>
  );
}

const LoadingSpinner = ({ open, text }) => (
  <Modal
    open={!!open}
    closeAfterTransition
    disableAutoFocus
    disableEnforceFocus
    disableRestoreFocus
    sx={{ zIndex: 3000 }}
    slotProps={{ backdrop: { className: 'loading-modal-backdrop' } }}
  >
    <Fade in={!!open}>
      <Box className="loading-spinner-box" role="status" aria-live="polite">
        <Mark />
        <Label text={text} />
      </Box>
    </Fade>
  </Modal>
);

export default LoadingSpinner;

/** Non-blocking version for page content (route loading, panels). */
export const InlineSpinner = ({ text, minHeight }) => (
  <div className="loading-inline" role="status" aria-live="polite" style={minHeight ? { minHeight } : undefined}>
    <Mark />
    <Label text={text} />
  </div>
);

// ---------------------------------------------------------------------------
const LoadingContext = createContext({ show: () => {}, hide: () => {}, run: (p) => p });

export function LoadingProvider({ children }) {
  const count = useRef(0);
  const [state, setState] = useState({ open: false, text: undefined });

  const show = useCallback((text) => { count.current += 1; setState({ open: true, text }); }, []);
  const hide = useCallback(() => { count.current = Math.max(0, count.current - 1); if (!count.current) setState((s) => ({ ...s, open: false })); }, []);
  const run = useCallback(async (promiseOrFn, text) => {
    show(text);
    try { return await (typeof promiseOrFn === 'function' ? promiseOrFn() : promiseOrFn); }
    finally { hide(); }
  }, [show, hide]);

  const value = useMemo(() => ({ show, hide, run }), [show, hide, run]);
  return (
    <LoadingContext.Provider value={value}>
      {children}
      <LoadingSpinner open={state.open} text={state.text} />
    </LoadingContext.Provider>
  );
}

export const useLoading = () => useContext(LoadingContext);
