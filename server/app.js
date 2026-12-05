import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDbHealth, getPool } from './db/pool.js';
import { createProductsRouter } from './routes/products.js';
import { createWilayasRouter } from './routes/wilayas.js';
import { createOrdersRouter } from './routes/orders.js';
import { createAuthRouter } from './routes/auth.js';
import { createAdminRouter } from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ db = getPool() } = {}) {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      const ok = await checkDbHealth(db);
      return res.json({ ok, database: 'mysql', status: ok ? 'connected' : 'error' });
    } catch (err) {
      return res.status(503).json({
        ok: false,
        database: 'mysql',
        status: 'disconnected',
        error: err.message,
      });
    }
  });

  app.use('/api/products', createProductsRouter(db));
  app.use('/api/wilayas', createWilayasRouter(db));
  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/admin', createAdminRouter(db));
  app.use('/api', createOrdersRouter(db));

  // Serve built React frontend in production if present
  const clientDist = path.resolve(__dirname, '../client/dist');
  app.use(express.static(clientDist));
  app.get(/^\/(?!api).*/, (_req, res, next) => {
    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) next();
    });
  });

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  return app;
}
