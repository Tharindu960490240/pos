import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Avatar, Box, Card, CardContent, CardHeader, Chip, Grid, LinearProgress, List, ListItem, ListItemAvatar, ListItemText,
  Skeleton, Stack, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { LineChart } from '@mui/x-charts/LineChart';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import PaymentsRounded from '@mui/icons-material/PaymentsRounded';
import ShoppingBagRounded from '@mui/icons-material/ShoppingBagRounded';
import AutoGraphRounded from '@mui/icons-material/AutoGraphRounded';
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import { api } from '../api/client';
import { useFormat } from '../context/SettingsContext';
import { METHOD_LABELS, PageHeader, STATUS_COLORS, StatCard } from '../components/common';

const pct = (a, b) => (b ? ((a - b) / b) * 100 : null);

export default function Dashboard() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const fmt = useFormat();
  const theme = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    setData(null);
    api.get('/reports/dashboard', { days }).then(setData).catch((e) => setError(e.message));
  }, [days]);

  if (error) return <Alert severity="error">{error}</Alert>;
  const k = data?.kpis;
  const maxCashier = Math.max(1, ...(data?.cashiers || []).map((c) => c.revenue));

  return (
    <>
      <PageHeader title="Reports" subtitle="How the shop is doing"
        actions={
          <ToggleButtonGroup size="small" exclusive value={days} onChange={(_, v) => v && setDays(v)}>
            {[7, 30, 90].map((d) => <ToggleButton key={d} value={d} sx={{ px: 2 }}>{d} days</ToggleButton>)}
          </ToggleButtonGroup>
        } />

      <Grid container spacing={2.5}>
        {[
          { label: "Today's sales", value: k && fmt.money(k.today_revenue), icon: <PaymentsRounded />, delta: k && pct(k.today_revenue, k.yesterday_revenue), hint: k && `${k.today_orders} orders · vs yesterday` },
          { label: `Revenue (${days}d)`, value: k && fmt.money(k.period_revenue), icon: <AutoGraphRounded />, color: 'secondary', delta: k && pct(k.period_revenue, k.prev_period_revenue), hint: 'vs previous period' },
          { label: `Orders (${days}d)`, value: k && fmt.number(k.period_orders), icon: <ShoppingBagRounded />, color: 'success', hint: k && `Avg ${fmt.money(k.avg_order_value)} per order` },
          { label: 'Low stock items', value: k && fmt.number(k.low_stock_count), icon: <WarningAmberRounded />, color: 'warning', hint: k && `Tax collected ${fmt.money(k.period_tax)}` },
        ].map((s) => (
          <Grid key={s.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            {data ? <StatCard {...s} /> : <Skeleton variant="rounded" height={132} />}
          </Grid>
        ))}

        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader title="Revenue trend" subheader={`Daily sales, last ${days} days`} slotProps={{ title: { variant: 'h6' } }} />
            <CardContent sx={{ pt: 0 }}>
              {data ? (
                <LineChart height={300} hideLegend grid={{ horizontal: true }}
                  margin={{ left: 10, right: 20 }}
                  xAxis={[{ data: data.daily.map((d) => d.day), scaleType: 'point', valueFormatter: (v) => fmt.day(v), tickLabelStyle: { fontSize: 11 } }]}
                  yAxis={[{ valueFormatter: (v) => fmt.compactMoney(v), width: 64 }]}
                  series={[{ data: data.daily.map((d) => d.revenue), area: true, showMark: false, curve: 'monotoneX', color: theme.palette.primary.main, label: 'Revenue', valueFormatter: (v) => fmt.money(v) }]}
                  sx={{ '& .MuiAreaPlot-root path, & .MuiAreaElement-root, & [class*="MuiAreaPlot"] path': { fillOpacity: 0.14 }, '& .MuiLineElement-root': { strokeWidth: 2.5 } }} />
              ) : <Skeleton variant="rounded" height={300} />}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader title="Sales by category" slotProps={{ title: { variant: 'h6' } }} />
            <CardContent sx={{ pt: 0 }}>
              {data ? (
                <PieChart height={300} hideLegend
                  series={[{ data: data.byCategory.map((c, i) => ({ id: i, value: c.revenue, label: c.name, color: c.color })),
                    innerRadius: 70, outerRadius: 120, paddingAngle: 1.5, cornerRadius: 4, valueFormatter: (v) => fmt.money(v.value),
                    highlightScope: { fade: 'global', highlight: 'item' } }]} />
              ) : <Skeleton variant="circular" width={240} height={240} sx={{ mx: 'auto' }} />}
              {data && (
                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
                  {data.byCategory.slice(0, 6).map((c) => (
                    <Chip key={c.name} size="small" variant="outlined" label={c.name}
                      avatar={<Box component="span" sx={{ bgcolor: c.color, borderRadius: '50%', width: '10px !important', height: '10px !important', ml: '8px !important' }} />} />
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader title="Busiest hours" subheader="Orders by hour of day" slotProps={{ title: { variant: 'h6' } }} />
            <CardContent sx={{ pt: 0 }}>
              {data ? (
                <BarChart height={260} hideLegend grid={{ horizontal: true }} margin={{ left: 0, right: 10 }}
                  xAxis={[{ data: data.hourly.map((h) => `${h.hour}:00`), scaleType: 'band', tickLabelStyle: { fontSize: 10 } }]}
                  yAxis={[{ width: 40 }]}
                  series={[{ data: data.hourly.map((h) => h.orders), color: theme.palette.secondary.main, label: 'Orders' }]}
                  borderRadius={6} />
              ) : <Skeleton variant="rounded" height={260} />}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader title="Top products" slotProps={{ title: { variant: 'h6' } }} />
            <List dense sx={{ pt: 0 }}>
              {(data?.topProducts || Array.from({ length: 6 })).map((p, i) => p ? (
                <ListItem key={p.product_id ?? i} secondaryAction={<Typography variant="body2" sx={{ fontWeight: 700 }}>{fmt.money(p.revenue)}</Typography>}>
                  <ListItemAvatar><Avatar sx={{ width: 32, height: 32, fontSize: 13, bgcolor: i < 3 ? 'primary.main' : 'action.selected', color: i < 3 ? '#fff' : 'text.primary' }}>{i + 1}</Avatar></ListItemAvatar>
                  <ListItemText primary={p.name} secondary={`${fmt.number(p.qty)} sold`} slotProps={{ primary: { noWrap: true, sx: { pr: 8 } } }} />
                </ListItem>
              ) : <ListItem key={i}><Skeleton width="100%" height={40} /></ListItem>)}
            </List>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader title="Payment methods" slotProps={{ title: { variant: 'h6' } }} />
            <CardContent sx={{ pt: 0 }}>
              <Stack spacing={2}>
                {(data?.byMethod || []).map((m) => {
                  const share = k?.period_revenue ? (m.revenue / k.period_revenue) * 100 : 0;
                  return (
                    <Box key={m.method}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{METHOD_LABELS[m.method]}</Typography>
                        <Typography variant="body2" color="text.secondary">{fmt.money(m.revenue)} · {share.toFixed(0)}%</Typography>
                      </Stack>
                      <LinearProgress variant="determinate" value={share} sx={{ height: 8, borderRadius: 4 }} />
                    </Box>
                  );
                })}
              </Stack>
              <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>Staff performance</Typography>
              <Stack spacing={1.25}>
                {(data?.cashiers || []).map((c) => (
                  <Box key={c.name}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                      <Typography variant="body2">{c.name}</Typography>
                      <Typography variant="body2" color="text.secondary">{fmt.money(c.revenue)}</Typography>
                    </Stack>
                    <LinearProgress variant="determinate" color="secondary" value={(c.revenue / maxCashier) * 100} sx={{ height: 5, borderRadius: 4 }} />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader title="Recent sales" slotProps={{ title: { variant: 'h6' } }} />
            <List dense sx={{ pt: 0 }}>
              {(data?.recent || []).map((s) => (
                <ListItem key={s.id} onClick={() => navigate(`/sales?open=${s.id}`)} sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
                  secondaryAction={<Stack sx={{ alignItems: 'flex-end' }}><Typography variant="body2" sx={{ fontWeight: 700 }}>{fmt.money(s.total)}</Typography>
                    <Chip size="small" variant="outlined" color={STATUS_COLORS[s.status]} label={s.status} sx={{ height: 18, fontSize: 10 }} /></Stack>}>
                  <ListItemText primary={s.invoice_no} secondary={`${s.customer_name || 'Walk-in'} · ${fmt.dateTime(s.created_at)}`} />
                </ListItem>
              ))}
            </List>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader title="Low stock" subheader="Reorder soon" slotProps={{ title: { variant: 'h6' } }} />
            <List dense sx={{ pt: 0 }}>
              {(data?.lowStock || []).length === 0 && data && <ListItem><CheckCircleRounded color="success" sx={{ mr: 1.5 }} /><ListItemText primary="All stocked up" /></ListItem>}
              {(data?.lowStock || []).map((p) => (
                <ListItem key={p.id} onClick={() => navigate(`/products?search=${encodeURIComponent(p.sku)}`)} sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
                  secondaryAction={<Chip size="small" color={p.stock <= 0 ? 'error' : 'warning'} label={p.stock <= 0 ? 'Out of stock' : `${p.stock} left`} />}>
                  <ListItemText primary={p.name} secondary={`${p.sku} · ${p.category_name || '—'}`} />
                </ListItem>
              ))}
            </List>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
