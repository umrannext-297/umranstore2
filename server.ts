import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleAdminListOrders,
  handleAdminUpdateOrderStatus,
  handleCheckout,
  handleHealth,
  handleNewsletterSubscribe,
  handleQuote,
} from './server/handlers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    const result = handleHealth();
    res.status(result.status).json(result.body);
  });

  app.post('/api/payments/quote', (req, res) => {
    const result = handleQuote(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/payments/prototype-checkout', async (req, res) => {
    const result = await handleCheckout(req.body, req.headers.authorization);
    res.status(result.status).json(result.body);
  });

  app.post('/api/newsletter', async (req, res) => {
    const result = await handleNewsletterSubscribe(req.body);
    res.status(result.status).json(result.body);
  });

  app.get('/api/admin/orders', async (req, res) => {
    const result = await handleAdminListOrders(req.headers.authorization);
    res.status(result.status).json(result.body);
  });

  app.patch('/api/admin/orders', async (req, res) => {
    const result = await handleAdminUpdateOrderStatus(req.body, req.headers.authorization);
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
