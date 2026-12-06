import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleAdminInsights,
  handleAdminListOrders,
  handleAdminProducts,
  handleAdminPromos,
  handleAdminUpdateOrderStatus,
  handleCheckout,
  handleHealth,
  handleNewsletterSubscribe,
  handleQuote,
  type RequestMeta,
} from './server/handlers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function extractMeta(req: express.Request): RequestMeta {
  const fwd = req.headers['x-forwarded-for'];
  const ip = Array.isArray(fwd) ? fwd[0] : fwd?.split(',')[0]?.trim() || req.ip || null;
  return {
    ip,
    origin: typeof req.headers.origin === 'string' ? req.headers.origin : null,
    host: typeof req.headers.host === 'string' ? req.headers.host : null,
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    const result = handleHealth();
    res.status(result.status).json(result.body);
  });

  app.post('/api/payments/quote', async (req, res) => {
    const result = await handleQuote(req.body, extractMeta(req));
    res.status(result.status).json(result.body);
  });

  app.post('/api/payments/prototype-checkout', async (req, res) => {
    const result = await handleCheckout(req.body, req.headers.authorization, extractMeta(req));
    res.status(result.status).json(result.body);
  });

  app.post('/api/newsletter', async (req, res) => {
    const result = await handleNewsletterSubscribe(req.body, extractMeta(req));
    res.status(result.status).json(result.body);
  });

  app.get('/api/admin/orders', async (req, res) => {
    const result = await handleAdminListOrders(req.headers.authorization, extractMeta(req));
    res.status(result.status).json(result.body);
  });

  app.patch('/api/admin/orders', async (req, res) => {
    const result = await handleAdminUpdateOrderStatus(
      req.body,
      req.headers.authorization,
      extractMeta(req)
    );
    res.status(result.status).json(result.body);
  });

  app.all('/api/admin/products', async (req, res) => {
    const result = await handleAdminProducts(
      req.method,
      req.body,
      req.headers.authorization,
      extractMeta(req)
    );
    res.status(result.status).json(result.body);
  });

  app.all('/api/admin/promos', async (req, res) => {
    const result = await handleAdminPromos(
      req.method,
      req.body,
      req.headers.authorization,
      extractMeta(req)
    );
    res.status(result.status).json(result.body);
  });

  app.all('/api/admin/insights', async (req, res) => {
    const result = await handleAdminInsights(
      req.method,
      req.body,
      req.headers.authorization,
      extractMeta(req)
    );
    res.status(result.status).json(result.body);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UmranStore server listening on port ${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
