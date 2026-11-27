import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import { requireAuth, requireRole } from './middleware/auth.js';
import { HttpError } from './utils/http.js';
import { query } from './db.js';
import authRoutes from './routes/auth.js';
import settingsRoutes from './routes/settings.js';
import { categories, taxRates } from './routes/catalog.js';
import productRoutes from './routes/products.js';
import customerRoutes from './routes/customers.js';
import salesRoutes from './routes/sales.js';
import userRoutes from './routes/users.js';
import reportRoutes from './routes/reports.js';
import publicRoutes from './routes/public.js';

const app = express();

// CORS_ORIGIN: comma-separated list of allowed frontend URLs, e.g.
//   https://my-pos.vercel.app,http://localhost:5173
// Leave empty or "*" to allow any origin (fine for demos; tokens are sent in headers, not cookies).
const origins = (process.env.CORS_ORIGIN || '*').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin: origins.includes('*') ? true : (origin, cb) => cb(null, !origin || origins.includes(origin)),
}));
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json({ limit: '3mb' })); // room for a base64 logo

app.get('/', (_req, res) => res.json({ name: 'T&S POS API', status: 'ok', health: '/api/health' }));
app.get('/api/health', async (_req, res) => {
  const { rows } = await query('SELECT now() AS time');
  res.json({ status: 'ok', db: 'connected', time: rows[0].time });
});

app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/categories', requireAuth, categories);
app.use('/api/tax-rates', requireAuth, taxRates);
app.use('/api/products', requireAuth, productRoutes);
app.use('/api/customers', requireAuth, customerRoutes);
app.use('/api/sales', requireAuth, salesRoutes);
app.use('/api/users', requireAuth, requireRole('admin'), userRoutes);
app.use('/api/reports', requireAuth, requireRole('manager'), reportRoutes);

app.use((_req, _res, next) => next(new HttpError(404, 'Route not found')));

// Express 5 forwards rejected promises from async handlers here automatically.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';
  if (err.code === '23505') { status = 409; message = `Duplicate value: ${err.detail || 'already exists'}`; }
  else if (err.code === '23503') { status = 400; message = 'Referenced record does not exist or is still in use'; }
  else if (err.code === '22P02') { status = 400; message = 'Invalid input'; }
  else if (err.type === 'entity.too.large') { status = 413; message = 'Upload is too large'; }
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : message, details: err.details });
});

export default app;
