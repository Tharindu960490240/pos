import { useEffect, useState } from 'react';
import {
  Box, Button, Card, CardActionArea, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, Stack, TextField, Typography,
} from '@mui/material';
import { useSnackbar } from '../components/ui/CustomSnackbar';
import AddRounded from '@mui/icons-material/AddRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PageHeader, useConfirm } from '../components/common';
import { CategoryIcon, ICON_NAMES } from '../const/categoryIcons';
import { Avatar, Tooltip } from '@mui/material';

const COLORS = ['#4F46E5', '#0EA5E9', '#14B8A6', '#22C55E', '#84CC16', '#FACC15', '#F59E0B', '#F97316', '#EF4444', '#EC4899', '#8B5CF6', '#64748B'];

export default function Categories() {
  const [rows, setRows] = useState([]);
  const [edit, setEdit] = useState(null);
  const { enqueueSnackbar } = useSnackbar();
  const [confirm, confirmDialog] = useConfirm();
  const { can } = useAuth();

  const load = () => api.get('/categories').then(setRows);
  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      if (edit.id) await api.put(`/categories/${edit.id}`, edit); else await api.post('/categories', edit);
      enqueueSnackbar('Category saved', { variant: 'success' }); setEdit(null); load();
    } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };
  const remove = async () => {
    if (!(await confirm({ title: `Delete ${edit.name}?`, message: 'Products in this category will become uncategorised.' }))) return;
    try { await api.del(`/categories/${edit.id}`); setEdit(null); load(); } catch (e) { enqueueSnackbar(e.message, { variant: 'error' }); }
  };

  return (
    <>
      <PageHeader title="Categories" subtitle="Group products for faster checkout and reporting"
        actions={<Button variant="contained" startIcon={<AddRounded />} onClick={() => setEdit({ name: '', icon: 'Inventory2', color: '#4F46E5', sort_order: rows.length })}>Add category</Button>} />
      <Grid container spacing={2}>
        {rows.map((c) => (
          <Grid key={c.id} size={{ xs: 6, sm: 4, md: 3, xl: 2 }}>
            <Card sx={{ borderTop: 4, borderTopColor: c.color }}>
              <CardActionArea onClick={() => setEdit(c)}>
                <CardContent>
                  <Avatar variant="rounded" sx={{ bgcolor: `${c.color}26`, color: c.color, width: 48, height: 48, mb: 1.5, borderRadius: 2.5 }}><CategoryIcon name={c.icon} /></Avatar>
                  <Typography variant="subtitle1" noWrap>{c.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{c.product_count} products</Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Dialog open={!!edit} onClose={() => setEdit(null)} maxWidth="xs" fullWidth>
        {edit && <>
          <DialogTitle>{edit.id ? 'Edit category' : 'New category'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField label="Name" autoFocus value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
              <Box>
                <Typography variant="caption" color="text.secondary">Icon</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 0.5, maxHeight: 260, overflowY: 'auto' }}>
                  {ICON_NAMES.map((i) => (
                    <Tooltip key={i} title={i.replace(/([a-z])([A-Z])/g, '$1 $2')}>
                      <IconButton onClick={() => setEdit({ ...edit, icon: i })}
                        sx={{ borderRadius: 2, border: 2, borderColor: edit.icon === i ? 'primary.main' : 'transparent', color: edit.icon === i ? edit.color : 'text.secondary' }}>
                        <CategoryIcon name={i} />
                      </IconButton>
                    </Tooltip>))}
                </Box>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Colour</Typography>
                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                  {COLORS.map((c) => <Box key={c} onClick={() => setEdit({ ...edit, color: c })} sx={{ width: 30, height: 30, borderRadius: '50%', bgcolor: c, cursor: 'pointer', outline: edit.color === c ? '3px solid' : 'none', outlineColor: 'text.primary', outlineOffset: 2 }} />)}
                </Stack>
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            {edit.id && can('admin') && <Button color="error" startIcon={<DeleteOutlineRounded />} onClick={remove}>Delete</Button>}
            <Box sx={{ flex: 1 }} />
            <Button onClick={() => setEdit(null)}>Cancel</Button>
            <Button variant="contained" onClick={save} disabled={!edit.name.trim()}>Save</Button>
          </DialogActions>
        </>}
      </Dialog>
      {confirmDialog}
    </>
  );
}
