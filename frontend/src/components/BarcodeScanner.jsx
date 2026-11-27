// Camera barcode scanner for phones, tablets and laptops (EAN-13, UPC, Code 128, QR, …).
// USB / Bluetooth scanners need nothing special: they type the code + Enter into the search box.
// Uses the browser's built-in BarcodeDetector where available (fast, Chrome/Android/Edge) and
// falls back to ZXing everywhere else (iPhone Safari, Firefox).
import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material';
import FlipCameraAndroidRounded from '@mui/icons-material/FlipCameraAndroidRounded';

export function beep(ok = true) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'square'; o.frequency.value = ok ? 1320 : 220;
    g.gain.setValueAtTime(0.08, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.13);
    o.onended = () => ctx.close();
  } catch { /* no audio */ }
}

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code', 'itf', 'codabar'];

/**
 * <BarcodeScanner open onClose onDetected={(code) => …} continuous />
 * continuous: keep scanning after each hit (till mode); otherwise closes after the first code.
 */
export default function BarcodeScanner({ open, onClose, onDetected, continuous = true, title = 'Scan barcode' }) {
  const videoRef = useRef(null);
  const [error, setError] = useState('');
  const [devices, setDevices] = useState([]);
  const [deviceId, setDeviceId] = useState(() => { try { return localStorage.getItem('pos_camera') || ''; } catch { return ''; } });
  const [last, setLast] = useState('');
  const lastHit = useRef({ code: '', at: 0 });
  const cb = useRef(onDetected);
  cb.current = onDetected;

  useEffect(() => {
    if (!open) return undefined;
    let stopped = false;
    let stream; let raf; let zxingControls;
    setError(''); setLast('');

    const hit = (code) => {
      const now = Date.now();
      if (code === lastHit.current.code && now - lastHit.current.at < 1500) return; // same item still in view
      lastHit.current = { code, at: now };
      beep(); setLast(code);
      navigator.vibrate?.(60);
      cb.current(code);
      if (!continuous) onClose();
    };

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot use the camera. Use https and a modern browser.');
        const constraints = { video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' } }, audio: false };

        if ('BarcodeDetector' in window) {
          const supported = await window.BarcodeDetector.getSupportedFormats?.().catch(() => FORMATS) || FORMATS;
          const detector = new window.BarcodeDetector({ formats: FORMATS.filter((f) => supported.includes(f)) });
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          if (stopped) return;
          const v = videoRef.current; v.srcObject = stream; await v.play();
          const loop = async () => {
            if (stopped) return;
            try { const codes = await detector.detect(v); if (codes[0]?.rawValue) hit(codes[0].rawValue); } catch { /* frame not ready */ }
            raf = setTimeout(loop, 120);
          };
          loop();
        } else {
          const { BrowserMultiFormatReader } = await import('@zxing/browser');
          const reader = new BrowserMultiFormatReader();
          zxingControls = await reader.decodeFromConstraints(constraints, videoRef.current, (result) => { if (result) hit(result.getText()); });
          if (stopped) zxingControls.stop();
        }
        const all = await navigator.mediaDevices.enumerateDevices();
        if (!stopped) setDevices(all.filter((d) => d.kind === 'videoinput'));
      } catch (e) {
        setError(e?.name === 'NotAllowedError' ? 'Camera permission was blocked. Allow camera access for this site in your browser settings, then try again.'
          : e?.name === 'NotFoundError' ? 'No camera was found on this device.' : e.message || 'Could not start the camera.');
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(raf);
      zxingControls?.stop();
      stream?.getTracks().forEach((t) => t.stop());
      const v = videoRef.current;
      if (v?.srcObject) { v.srcObject.getTracks?.().forEach((t) => t.stop()); v.srcObject = null; }
    };
  }, [open, deviceId, continuous, onClose]);

  const nextCamera = () => {
    if (devices.length < 2) return;
    const i = devices.findIndex((d) => d.deviceId === deviceId);
    const next = devices[(i + 1) % devices.length].deviceId;
    setDeviceId(next);
    try { localStorage.setItem('pos_camera', next); } catch { /* optional */ }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {error ? <Alert severity="error">{error}</Alert> : (
          <Box sx={{ position: 'relative', borderRadius: 3, overflow: 'hidden', bgcolor: '#000', aspectRatio: '4 / 3' }}>
            <Box component="video" ref={videoRef} muted playsInline sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            {/* aiming window */}
            <Box sx={{ position: 'absolute', inset: '28% 12%', border: '3px solid rgba(255,255,255,.9)', borderRadius: 3, boxShadow: '0 0 0 2000px rgba(0,0,0,.35)' }}>
              <Box sx={{ position: 'absolute', left: 8, right: 8, top: '50%', height: 2, bgcolor: 'error.main', boxShadow: '0 0 8px red',
                animation: 'scanline 1.6s ease-in-out infinite', '@keyframes scanline': { '0%,100%': { transform: 'translateY(-40px)' }, '50%': { transform: 'translateY(40px)' } } }} />
            </Box>
          </Box>
        )}
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="body2" color="text.secondary">
            {last ? <>Last scanned: <b>{last}</b></> : 'Hold the barcode inside the box.'}
          </Typography>
          {devices.length > 1 && (
            <TextField select size="small" label="Camera" value={deviceId} onChange={(e) => { setDeviceId(e.target.value); try { localStorage.setItem('pos_camera', e.target.value); } catch { /* */ } }} sx={{ minWidth: 160 }}>
              <MenuItem value="">Back camera (default)</MenuItem>
              {devices.map((d, i) => <MenuItem key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</MenuItem>)}
            </TextField>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        {devices.length > 1 && <Button startIcon={<FlipCameraAndroidRounded />} onClick={nextCamera}>Switch camera</Button>}
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" onClick={onClose}>Done</Button>
      </DialogActions>
    </Dialog>
  );
}
