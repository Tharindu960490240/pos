// Ported from the AFC portal (src/components/screens/CustomSnackbar.js).
// Same look and props:  <CustomSnackbar open severity message onClose anchorOrigin />
// Plus a provider so any screen can call:  const { enqueueSnackbar } = useSnackbar();
//                                          enqueueSnackbar('Saved', { variant: 'success' });
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Slide from '@mui/material/Slide';
import IconButton from '@mui/material/IconButton';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import ErrorRounded from '@mui/icons-material/ErrorRounded';
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import InfoRounded from '@mui/icons-material/InfoRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';

import '../../styles/customSnackbar.css';

const AUTO_HIDE = 4000;

const VARIANTS = {
  success: { title: 'Success', Icon: CheckCircleRounded },
  error: { title: 'Something went wrong', Icon: ErrorRounded },
  warning: { title: 'Please note', Icon: WarningAmberRounded },
  info: { title: 'Information', Icon: InfoRounded },
};

const SlideFromRight = (props) => <Slide {...props} direction="left" />;

const CustomSnackbar = ({
  open,
  severity = 'info',
  title,
  message,
  onClose,
  onExited,
  autoHideDuration = AUTO_HIDE,
  anchorOrigin = { vertical: 'top', horizontal: 'right' },
}) => {
  const v = VARIANTS[severity] || VARIANTS.info;
  const Icon = v.Icon;

  const handleClose = (event, reason) => {
    if (reason === 'clickaway') return; // a stray click should not hide the message
    if (onClose) onClose(event, reason);
  };

  return (
    <Snackbar
      anchorOrigin={anchorOrigin}
      open={open}
      autoHideDuration={autoHideDuration}
      onClose={handleClose}
      slots={{ transition: SlideFromRight }}
      slotProps={{ transition: { onExited } }}
      sx={{ displayPrint: 'none', top: { xs: 72, sm: 80 } }}
    >
      <div className={`afc-toast afc-toast-${severity}`} role="alert">
        <span className="afc-toast-icon">
          <Icon fontSize="small" />
        </span>

        <div className="afc-toast-body">
          <strong className="afc-toast-title">{title || v.title}</strong>
          <span className="afc-toast-message">{message}</span>
        </div>

        <IconButton size="small" className="afc-toast-close" aria-label="Close" onClick={(e) => handleClose(e, 'closeButton')}>
          <CloseRounded fontSize="small" />
        </IconButton>

        {/* shrinking bar = time left before the message hides */}
        <span className="afc-toast-progress" style={{ animationDuration: `${autoHideDuration}ms` }} />
      </div>
    </Snackbar>
  );
};

export default CustomSnackbar;

// ---------------------------------------------------------------------------
// App-wide provider: shows one toast at a time, queues the rest.
// ---------------------------------------------------------------------------
const SnackbarContext = createContext({ enqueueSnackbar: () => {}, closeSnackbar: () => {} });

export function SnackbarProvider({ children }) {
  const queue = useRef([]);
  const currentRef = useRef(null);
  const [current, setCurrent] = useState(null);
  const [open, setOpen] = useState(false);

  const display = useCallback((item) => { currentRef.current = item; setCurrent(item); setOpen(!!item); }, []);
  const showNext = useCallback(() => display(queue.current.shift() || null), [display]);

  const enqueueSnackbar = useCallback((message, opts = {}) => {
    const item = { key: Date.now() + Math.random(), message: String(message), severity: opts.variant || 'info', title: opts.title, autoHideDuration: opts.autoHideDuration };
    // Ignore an exact repeat of what is showing or waiting (e.g. the same error fired twice).
    if (currentRef.current?.message === item.message || queue.current.some((q) => q.message === item.message)) return;
    if (!currentRef.current) return display(item);
    queue.current.push(item);
    setOpen(false); // hide the current one; onExited shows the next
  }, [display]);

  const closeSnackbar = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ enqueueSnackbar, closeSnackbar }), [enqueueSnackbar, closeSnackbar]);

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      {current && (
        <CustomSnackbar key={current.key} open={open} severity={current.severity} title={current.title} message={current.message}
          autoHideDuration={current.autoHideDuration} onClose={() => setOpen(false)} onExited={showNext} />
      )}
    </SnackbarContext.Provider>
  );
}

export const useSnackbar = () => useContext(SnackbarContext);
