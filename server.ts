import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeOrderQuote } from './src/data/catalogPrices.ts';
import type { ShippingOption, OrderItemInput } from './src/data/catalogPrices.ts';
import type { CurrencyCode } from './src/utils/currency.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const VALID_CURRENCIES: CurrencyCode[] = ['BND', 'IDR', 'MYR'];
const VALID_SHIPPING: ShippingOption[] = ['brunei-muara', 'belait-temburong', 'warehouse-pickup'];
const VALID_GATEWAYS = ['card', 'wise', 'cod'] as const;

type PaymentGateway = (typeof VALID_GATEWAYS)[number];

interface PrototypeOrder {
  orderId: string;
  gateway: PaymentGateway;
  status: 'confirmed' | 'pending-cod';
  currency: CurrencyCode;
  totalBND: number;
  totalInCurrency: number;
  customerName: string;
  customerPhone: string;
  shippingOption: ShippingOption;
  createdAt: string;
}

const orderStore = new Map<string, PrototypeOrder>();

function validateCheckoutPayload(body: unknown): {
  items: OrderItemInput[];
  currency: CurrencyCode;
  shippingOption: ShippingOption;
  voucherCode?: string;
  gateway: PaymentGateway;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
} {
  if (!body || typeof body !== 'object') {
    throw new Error('Data pesanan tidak sah.');
  }
  const data = body as Record<string, unknown>;

  const rawCurrency = String(data.currency || 'BND').toUpperCase() as CurrencyCode;
  if (!VALID_CURRENCIES.includes(rawCurrency)) {
    throw new Error('Mata wang tidak disokong.');
  }

  const rawShipping = String(data.shippingOption || 'brunei-muara') as ShippingOption;
  if (!VALID_SHIPPING.includes(rawShipping)) {
    throw new Error('Kaedah penghantaran tidak sah.');
  }

  const rawGateway = String(data.gateway || 'card') as PaymentGateway;
  if (!VALID_GATEWAYS.includes(rawGateway)) {
    throw new Error('Gerbang pembayaran tidak sah.');
  }

  const customer = (data.customer && typeof data.customer === 'object'
    ? data.customer
    : {}) as Record<string, unknown>;

  const customerName = String(customer.name || '').trim().slice(0, 100);
  const customerPhone = String(customer.phone || '').trim().slice(0, 32);
  const customerAddress = String(customer.address || '').trim().slice(0, 300);

  if (customerName.length < 2) {
    throw new Error('Sila masukkan nama penuh yang sah.');
  }
  if (customerPhone.length < 6) {
    throw new Error('Sila masukkan nombor WhatsApp yang sah.');
  }
  if (rawShipping !== 'warehouse-pickup' && customerAddress.length < 5) {
    throw new Error('Sila lengkapkan alamat penghantaran.');
  }

  return {
    items: (Array.isArray(data.items) ? data.items : []) as OrderItemInput[],
    currency: rawCurrency,
    shippingOption: rawShipping,
    gateway: rawGateway,
    voucherCode: data.voucherCode ? String(data.voucherCode) : undefined,
    customerName,
    customerPhone,
    customerAddress,
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: 'prototype' });
  });

  // Authoritative server-side order quote
  app.post('/api/payments/quote', (req, res) => {
    try {
      const data = req.body as Record<string, unknown>;
      const currency = String(data?.currency || 'BND').toUpperCase() as CurrencyCode;
      if (!VALID_CURRENCIES.includes(currency)) {
        res.status(400).json({ error: 'Mata wang tidak sah.' });
        return;
      }
      const shippingOption = String(data?.shippingOption || 'brunei-muara') as ShippingOption;
      const quote = computeOrderQuote({
        items: (Array.isArray(data?.items) ? data.items : []) as OrderItemInput[],
        currency,
        shippingOption,
        voucherCode: data?.voucherCode ? String(data.voucherCode) : undefined,
      });
      res.json(quote);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mengira jumlah pesanan.';
      res.status(400).json({ error: message });
    }
  });

  // Prototype payment gateway endpoint (supports card, wise, and cod)
  app.post('/api/payments/prototype-checkout', (req, res) => {
    try {
      const payload = validateCheckoutPayload(req.body);
      const quote = computeOrderQuote({
        items: payload.items,
        currency: payload.currency,
        shippingOption: payload.shippingOption,
        voucherCode: payload.voucherCode,
      });

      const orderRecord: PrototypeOrder = {
        orderId: quote.orderId,
        gateway: payload.gateway,
        status: payload.gateway === 'cod' ? 'pending-cod' : 'confirmed',
        currency: quote.currency,
        totalBND: quote.totalBND,
        totalInCurrency: quote.totalInCurrency,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        shippingOption: payload.shippingOption,
        createdAt: new Date().toISOString(),
      };

      orderStore.set(quote.orderId, orderRecord);

      res.json({
        confirmed: true,
        prototype: true,
        order: orderRecord,
        quote,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ralat memproses pesanan prototaip.';
      res.status(400).json({ error: message });
    }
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
    console.log(`UmranStore prototype server listening on port ${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
