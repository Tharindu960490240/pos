// Print shelf / product barcode labels: on an A4 sheet (3 × 8 = 24 labels, e.g. Avery L7159 / 65 × 38 mm style)
// or on a label printer roll (one 50 × 30 mm label per page: Zebra, Brother, Dymo, Xprinter, …).
import { useEffect, useState } from 'react';
import {
  Autocomplete, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, List, ListItem, ListItemText, Stack,
  Switch, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import PrintRounded from '@mui/icons-material/PrintRounded';
import { api } from '../api/client';
import { useFormat, useSettings } from '../context/SettingsContext';
import { Barcode } from './Receipt';
import { printElement } from '../utils/print';

export function makeEan13() {
  const body = '2' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0');
  const sum = [...body].reduce((a, d, i) => a + Number(d) * (i % 2 ? 3 : 1), 0);
  return body + ((10 - (sum % 10)) % 10);
}

function Label({ p, showPrice, showName, layout }) {
  const fmt = useFormat();
  const { settings } = useSettings();
  return (
    <Box className="label" sx={{ border: '1px dashed #bbb', borderRadius: 1, p: 0.75, bgcolor: '#fff', color: '#000', textAlign: 'center', overflow: 'hidden',
      display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 0.25,
      width: layout === 'roll' ? 189 : '100%', height: layout === 'roll' ? 113 : 140, fontFamily: 'Arial, sans-serif' }}>
      <Box sx={{ fontSize: 9, opacity: 0.7, lineHeight: 1 }}>{settings.company_name}</Box>
      {showName && <Box sx={{ fontSize: 11, fontWeight: 700, lineHeight: 1.15, maxHeight: 26, overflow: 'hidden' }}>{p.name}</Box>}
      {showPrice && <Box sx={{ fontSize: 16, fontWeight: 800, lineHeight: 1.1 }}>{fmt.money(p.price)}{p.sold_by_weight ? <span style={{ fontSize: 10 }}>/{p.unit}</span> : null}</Box>}
      {p.barcode ? <Barcode value={p.barcode} height={layout === 'roll' ? 30 : 38} width={1.3} fontSize={10} /> : <Box sx={{ fontSize: 10, color: '#c00' }}>No barcode</Box>}
    </Box>
  );
}

export default function LabelPrinter({ open, onClose, initial = [] }) {
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState([]);
  const [input, setInput] = useState('');
  const [layout, setLayout] = useState('a4');
  const [showPrice, setShowPrice] = useState(true);
  const [showName, setShowName] = useState(true);

  useEffect(() => { if (open) setItems(initial.map((p) => ({ p, copies: 1 }))); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => api.get('/products', { search: input, active: true, pageSize: 20 }).then((r) => setOptions(r.rows)).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [input, open]);

  const labels = items.flatMap(({ p, copies }) => Array.from({ length: Math.max(0, Math.min(500, copies)) }, (_, i) => ({ p, key: `${p.id}-${i}` })));

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Print barcode labels</DialogTitle>
      <DialogContent>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
          <Box sx={{ width: { md: 340 }, flexShrink: 0, displayPrint: 'none' }}>
            <Autocomplete options={options} filterOptions={(x) => x} getOptionLabel={(o) => `${o.name} · ${o.sku}`} value={null} blurOnSelect
              onInputChange={(_, v) => setInput(v)} onChange={(_, p) => p && setItems((it) => it.some((x) => x.p.id === p.id) ? it : [...it, { p, copies: 1 }])}
              renderInput={(params) => <TextField {...params} label="Add product" placeholder="Search name, SKU or barcode" />} />
            <List dense>
              {items.map(({ p, copies }, i) => (
                <ListItem key={p.id} disableGutters secondaryAction={
                  <IconButton edge="end" onClick={() => setItems(items.filter((_, j) => j !== i))}><DeleteOutlineRounded fontSize="small" /></IconButton>}>
                  <ListItemText primary={p.name} secondary={p.barcode || 'no barcode'} slotProps={{ primary: { noWrap: true } }} sx={{ mr: 1 }} />
                  <TextField type="number" size="small" label="Copies" value={copies} sx={{ width: 84, mr: 4 }}
                    onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, copies: Number(e.target.value) } : x))} slotProps={{ htmlInput: { min: 1, max: 500 } }} />
                </ListItem>
              ))}
            </List>
            <Typography variant="subtitle2" sx={{ mt: 1 }}>Paper</Typography>
            <ToggleButtonGroup fullWidth size="small" exclusive value={layout} onChange={(_, v) => v && setLayout(v)} sx={{ my: 1 }}>
              <ToggleButton value="a4">A4 sheet (24)</ToggleButton>
              <ToggleButton value="roll">Label roll 50×30</ToggleButton>
            </ToggleButtonGroup>
            <FormControlLabel control={<Switch checked={showName} onChange={(e) => setShowName(e.target.checked)} />} label="Product name" />
            <FormControlLabel control={<Switch checked={showPrice} onChange={(e) => setShowPrice(e.target.checked)} />} label="Price" />
            <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
              Products without a barcode: open the product and press "Generate" to give it an in-store barcode.
            </Typography>
          </Box>
          <Box sx={{ flex: 1, bgcolor: 'action.hover', borderRadius: 2, p: 2, maxHeight: '65vh', overflow: 'auto' }}>
            {labels.length === 0 ? <Typography color="text.secondary">Add products to see the labels.</Typography> : (
              <Box id="print-labels" data-layout={layout}
                sx={{ display: 'grid', gap: 1, gridTemplateColumns: layout === 'a4' ? 'repeat(3, 1fr)' : 'repeat(auto-fill, 189px)' }}>
                {labels.map(({ p, key }) => <Label key={key} p={p} showPrice={showPrice} showName={showName} layout={layout} />)}
              </Box>
            )}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{labels.length} labels</Typography>
        <Button onClick={onClose}>Close</Button>
        <Button variant="contained" startIcon={<PrintRounded />} disabled={!labels.length} onClick={() => printElement(document.getElementById('print-labels'), { paper: layout === 'roll' ? 'labels-roll' : 'labels-a4' })}>Print labels</Button>
      </DialogActions>
    </Dialog>
  );
}
