import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { CATALOG_PRICES, computeOrderQuote } from '../src/data/catalogPrices.js';
import type { OrderItemInput, ShippingOption } from '../src/data/catalogPrices.js';
import { convertAmount, type CurrencyCode } from '../src/utils/currency.js';
import {
  getNotificationConfigStatus,
  sendOrderAndPaymentNotifications,
  sendPaymentStatusUpdateNotification,
} from './notifications.js';

const VALID_CURRENCIES: CurrencyCode[] = ['BND', 'IDR', 'MYR'];
const VALID_SHIPPING: ShippingOption[] = ['brunei-muara', 'belait-temburong', 'warehouse-pickup'];
const VALID_GATEWAYS = ['card', 'wise', 'cod'] as const;
const VALID_ORDER_STATUSES = [
  'pending-cod',
  'confirmed',
  'processing',
  'shipped',
  'completed',
  'cancelled',
] as const;

export type PaymentGateway = (typeof VALID_GATEWAYS)[number];
export type OrderStatus = (typeof VALID_ORDER_STATUSES)[number];

export interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
}

export interface RequestMeta {
  ip?: string | null;
  origin?: string | null;
  host?: string | null;
}

class ClientValidationError extends Error {}

let cachedAdminClient: SupabaseClient | null = null;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(
  bucket: string,
  ip: string | null | undefined,
  maxRequests: number,
  windowMs: number
): HandlerResult | null {
  const key = `${bucket}:${ip || 'unknown'}`;
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  if (entry.count >= maxRequests) {
    return {
      status: 429,
      body: { error: 'Terlalu banyak permintaan. Sila cuba sebentar lagi.' },
    };
  }

  entry.count += 1;
  return null;
}

export function isOriginAllowed(meta?: RequestMeta): boolean {
  if (!meta?.origin) return true;
  try {
    const originUrl = new URL(meta.origin);
    if (meta.host && originUrl.host === meta.host) {
      return true;
    }
    const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (extraOrigins.includes(meta.origin)) {
      return true;
    }
    if (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1') {
      return process.env.NODE_ENV !== 'production';
    }
    return false;
  } catch {
    return false;
  }
}

function sanitizeText(value: unknown, maxLength: number): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return { url, serviceRoleKey };
}

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;
  const { url, serviceRoleKey } = getSupabaseConfig();
  if (!url || !serviceRoleKey) {
    throw new Error('Konfigurasi pelayan belum lengkap.');
  }
  cachedAdminClient = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  return cachedAdminClient;
}

export function extractBearerToken(authHeader: string | null | undefined): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : null;
}

export async function requireAuthenticatedUser(
  authHeader: string | null | undefined
): Promise<{ user: User | null; error?: HandlerResult }> {
  const token = extractBearerToken(authHeader);
  if (!token) {
    return {
      user: null,
      error: {
        status: 401,
        body: { error: 'Sila daftar atau log masuk terlebih dahulu sebelum meneruskan checkout.' },
      },
    };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return {
      user: null,
      error: {
        status: 401,
        body: { error: 'Sesi anda tidak sah atau telah tamat. Sila log masuk semula.' },
      },
    };
  }

  return { user: data.user };
}

export function isAdminUser(user: User | null | undefined): boolean {
  return Boolean(user && user.app_metadata && user.app_metadata.role === 'admin');
}

async function requireAdmin(
  authHeader: string | null | undefined,
  meta: RequestMeta | undefined,
  bucket: string,
  limit = 60
): Promise<{ user?: User; error?: HandlerResult }> {
  if (!isOriginAllowed(meta)) {
    return { error: { status: 403, body: { error: 'Origin permintaan tidak dibenarkan.' } } };
  }
  const limited = checkRateLimit(bucket, meta?.ip, limit, 60_000);
  if (limited) return { error: limited };

  const auth = await requireAuthenticatedUser(authHeader);
  if (auth.error || !auth.user) return { error: auth.error! };
  if (!isAdminUser(auth.user)) {
    return { error: { status: 403, body: { error: 'Akses ditolak. Akaun admin diperlukan.' } } };
  }
  return { user: auth.user };
}

async function computeAuthoritativeQuote(params: {
  items: OrderItemInput[];
  currency: CurrencyCode;
  shippingOption: ShippingOption;
  voucherCode?: string;
}) {
  const { items, currency, shippingOption, voucherCode } = params;

  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    throw new ClientValidationError('Senarai produk dalam beg tidak sah.');
  }

  const supabase = getSupabaseAdmin();
  const itemIds = [...new Set(items.map((i) => sanitizeText(i.id, 64)).filter(Boolean))];
  const { data: dbProducts } = await supabase
    .from('products')
    .select('id, name, price_bnd, in_stock')
    .in('id', itemIds);

  const productMap = new Map<string, { id: string; name: string; priceBND: number; inStock: boolean }>();
  for (const row of dbProducts || []) {
    productMap.set(String(row.id), {
      id: String(row.id),
      name: String(row.name),
      priceBND: Number(row.price_bnd),
      inStock: Boolean(row.in_stock),
    });
  }
  // Fallback to static catalog if any item wasn't in DB
  for (const staticEntry of CATALOG_PRICES) {
    if (!productMap.has(staticEntry.id)) {
      productMap.set(staticEntry.id, {
        id: staticEntry.id,
        name: staticEntry.name,
        priceBND: staticEntry.priceBND,
        inStock: true,
      });
    }
  }

  let subtotalBND = 0;
  const lineItems: Array<{
    id: string;
    name: string;
    size: string;
    color: string;
    quantity: number;
    unitPriceBND: number;
    unitPriceInCurrency: number;
  }> = [];

  for (const item of items) {
    const product = productMap.get(String(item.id));
    if (!product) {
      throw new ClientValidationError(`Produk tidak dijumpai: ${sanitizeText(item.id, 40)}`);
    }
    if (!product.inStock) {
      throw new ClientValidationError(`Maaf, ${product.name} sedang kehabisan stok.`);
    }
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new ClientValidationError(`Kuantiti tidak sah untuk ${product.name}`);
    }
    subtotalBND += product.priceBND * qty;
    lineItems.push({
      id: product.id,
      name: product.name,
      size: sanitizeText(item.size || 'M', 24) || 'M',
      color: sanitizeText(item.color || 'Standard', 32) || 'Standard',
      quantity: qty,
      unitPriceBND: product.priceBND,
      unitPriceInCurrency: convertAmount(product.priceBND, currency),
    });
  }

  let discountBND = 0;
  let appliedVoucherCode: string | null = null;
  const normalizedCode = sanitizeText(voucherCode, 32).toUpperCase();

  if (normalizedCode) {
    const { data: promo } = await supabase
      .from('promos')
      .select('code, discount_type, discount_value, min_subtotal_bnd, is_active')
      .eq('code', normalizedCode)
      .eq('is_active', true)
      .maybeSingle();

    if (promo && subtotalBND >= Number(promo.min_subtotal_bnd || 0)) {
      appliedVoucherCode = String(promo.code);
      if (promo.discount_type === 'percent') {
        discountBND = Math.round(subtotalBND * (Number(promo.discount_value) / 100));
      } else {
        discountBND = Math.min(subtotalBND, Number(promo.discount_value));
      }
    } else {
      // Fallback to static computeOrderQuote voucher rules if promos table wasn't matched
      const fallback = computeOrderQuote({ items: [{ id: 'umr-01', size: 'M', color: 'Standard', quantity: 1 }], currency, shippingOption, voucherCode: normalizedCode });
      if (fallback.appliedVoucherCode) {
        appliedVoucherCode = fallback.appliedVoucherCode;
        if (normalizedCode === 'GENZ10') discountBND = Math.round(subtotalBND * 0.1);
        else if (normalizedCode === 'UMRANVIBES') discountBND = Math.min(subtotalBND, 8);
        else if (normalizedCode === 'VIP5') discountBND = Math.min(subtotalBND, 5);
      }
    }
  }

  const freeShippingThresholdBND = 50;
  let shippingFeeBND = 0;
  if (shippingOption === 'warehouse-pickup') {
    shippingFeeBND = 0;
  } else if (shippingOption === 'brunei-muara') {
    shippingFeeBND = subtotalBND >= freeShippingThresholdBND ? 0 : 3;
  } else if (shippingOption === 'belait-temburong') {
    shippingFeeBND = 5;
  } else {
    throw new ClientValidationError('Pilihan penghantaran tidak sah.');
  }

  const totalBND = Math.max(1, subtotalBND - discountBND + shippingFeeBND);
  const totalInCurrency = convertAmount(totalBND, currency);
  const orderId = `UMR-BN-${Date.now().toString().slice(-6)}`;

  return {
    orderId,
    currency,
    subtotalBND,
    discountBND,
    shippingFeeBND,
    totalBND,
    totalInCurrency,
    appliedVoucherCode,
    lineItems,
  };
}

function validateCheckoutPayload(body: unknown): {
  items: OrderItemInput[];
  currency: CurrencyCode;
  shippingOption: ShippingOption;
  voucherCode?: string;
  gateway: PaymentGateway;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  saveToProfile: boolean;
} {
  if (!body || typeof body !== 'object') {
    throw new ClientValidationError('Data pesanan tidak sah.');
  }
  const data = body as Record<string, unknown>;

  const rawCurrency = sanitizeText(data.currency || 'BND', 8).toUpperCase() as CurrencyCode;
  if (!VALID_CURRENCIES.includes(rawCurrency)) {
    throw new ClientValidationError('Mata wang tidak disokong.');
  }

  const rawShipping = sanitizeText(data.shippingOption || 'brunei-muara', 32) as ShippingOption;
  if (!VALID_SHIPPING.includes(rawShipping)) {
    throw new ClientValidationError('Kaedah penghantaran tidak sah.');
  }

  const rawGateway = sanitizeText(data.gateway || 'card', 16) as PaymentGateway;
  if (!VALID_GATEWAYS.includes(rawGateway)) {
    throw new ClientValidationError('Gerbang pembayaran tidak sah.');
  }

  const customer = (
    data.customer && typeof data.customer === 'object' ? data.customer : {}
  ) as Record<string, unknown>;

  const customerName = sanitizeText(customer.name, 100);
  const customerPhone = sanitizeText(customer.phone, 32);
  const customerAddress = sanitizeText(customer.address, 300);

  if (customerName.length < 2) {
    throw new ClientValidationError('Sila masukkan nama penuh yang sah.');
  }
  if (customerPhone.length < 6) {
    throw new ClientValidationError('Sila masukkan nombor WhatsApp yang sah.');
  }
  if (rawShipping !== 'warehouse-pickup' && customerAddress.length < 5) {
    throw new ClientValidationError('Sila lengkapkan alamat penghantaran.');
  }

  return {
    items: (Array.isArray(data.items) ? data.items : []) as OrderItemInput[],
    currency: rawCurrency,
    shippingOption: rawShipping,
    gateway: rawGateway,
    voucherCode: data.voucherCode ? sanitizeText(data.voucherCode, 32) : undefined,
    customerName,
    customerPhone,
    customerAddress,
    saveToProfile: data.saveToProfile !== false,
  };
}

export function handleHealth(): HandlerResult {
  const { url, serviceRoleKey } = getSupabaseConfig();
  return {
    status: 200,
    body: {
      ok: true,
      mode: 'supabase',
      supabaseConfigured: Boolean(url && serviceRoleKey),
      notifications: getNotificationConfigStatus(),
    },
  };
}

export async function handleQuote(body: unknown, meta?: RequestMeta): Promise<HandlerResult> {
  if (!isOriginAllowed(meta)) {
    return { status: 403, body: { error: 'Origin permintaan tidak dibenarkan.' } };
  }
  const limited = checkRateLimit('quote', meta?.ip, 60, 60_000);
  if (limited) return limited;

  try {
    const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const currency = sanitizeText(data.currency || 'BND', 8).toUpperCase() as CurrencyCode;
    if (!VALID_CURRENCIES.includes(currency)) {
      return { status: 400, body: { error: 'Mata wang tidak disokong.' } };
    }
    const shippingOption = sanitizeText(data.shippingOption || 'brunei-muara', 32) as ShippingOption;
    const quote = await computeAuthoritativeQuote({
      items: (Array.isArray(data.items) ? data.items : []) as OrderItemInput[],
      currency,
      shippingOption,
      voucherCode: data.voucherCode ? sanitizeText(data.voucherCode, 32) : undefined,
    });
    return { status: 200, body: quote as unknown as Record<string, unknown> };
  } catch (err) {
    if (err instanceof ClientValidationError) {
      return { status: 400, body: { error: err.message } };
    }
    return { status: 400, body: { error: 'Gagal mengira jumlah pesanan.' } };
  }
}

export async function handleCheckout(
  body: unknown,
  authHeader: string | null | undefined,
  meta?: RequestMeta
): Promise<HandlerResult> {
  if (!isOriginAllowed(meta)) {
    return { status: 403, body: { error: 'Origin permintaan tidak dibenarkan.' } };
  }
  const limited = checkRateLimit('checkout', meta?.ip, 15, 60_000);
  if (limited) return limited;

  try {
    const auth = await requireAuthenticatedUser(authHeader);
    if (auth.error || !auth.user) {
      return auth.error!;
    }

    const payload = validateCheckoutPayload(body);
    const quote = await computeAuthoritativeQuote({
      items: payload.items,
      currency: payload.currency,
      shippingOption: payload.shippingOption,
      voucherCode: payload.voucherCode,
    });

    const supabase = getSupabaseAdmin();
    const orderStatus: OrderStatus = payload.gateway === 'cod' ? 'pending-cod' : 'confirmed';

    const { data: insertedOrder, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: auth.user.id,
        order_id: quote.orderId,
        gateway: payload.gateway,
        status: orderStatus,
        currency: quote.currency,
        subtotal_bnd: quote.subtotalBND,
        discount_bnd: quote.discountBND,
        shipping_fee_bnd: quote.shippingFeeBND,
        total_bnd: quote.totalBND,
        total_in_currency: quote.totalInCurrency,
        applied_voucher_code: quote.appliedVoucherCode,
        shipping_option: payload.shippingOption,
        customer_name: payload.customerName,
        customer_phone: payload.customerPhone,
        customer_address: payload.customerAddress,
      })
      .select('*')
      .single();

    if (orderError) {
      console.error('Order insert failed:', orderError.code, orderError.message);
      return { status: 500, body: { error: 'Gagal merekod pesanan. Sila cuba sebentar lagi.' } };
    }

    const itemRows = quote.lineItems.map((line) => ({
      order_id: quote.orderId,
      product_id: line.id,
      product_name: line.name,
      size: line.size,
      color: line.color,
      quantity: line.quantity,
      unit_price_bnd: line.unitPriceBND,
      unit_price_in_currency: line.unitPriceInCurrency,
    }));

    const { error: itemsError } = await supabase.from('order_items').insert(itemRows);
    if (itemsError) {
      console.error('Order items insert failed:', itemsError.code, itemsError.message);
      return { status: 500, body: { error: 'Gagal menyimpan item pesanan. Sila cuba sebentar lagi.' } };
    }

    if (payload.saveToProfile) {
      await supabase.from('profiles').upsert(
        {
          id: auth.user.id,
          email: auth.user.email || '',
          full_name: payload.customerName,
          phone: payload.customerPhone,
          default_address: payload.customerAddress,
          preferred_shipping: payload.shippingOption,
          role: isAdminUser(auth.user) ? 'admin' : 'customer',
        },
        { onConflict: 'id' }
      );
    }

    const notifications = await sendOrderAndPaymentNotifications({
      orderId: quote.orderId,
      gateway: payload.gateway,
      status: orderStatus,
      currency: quote.currency,
      subtotalBND: quote.subtotalBND,
      discountBND: quote.discountBND,
      shippingFeeBND: quote.shippingFeeBND,
      totalBND: quote.totalBND,
      totalInCurrency: quote.totalInCurrency,
      appliedVoucherCode: quote.appliedVoucherCode,
      shippingOption: payload.shippingOption,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      customerAddress: payload.customerAddress,
      customerEmail: auth.user.email,
      lineItems: quote.lineItems,
    });

    return {
      status: 200,
      body: {
        confirmed: true,
        prototype: true,
        order: insertedOrder,
        quote,
        notifications,
      },
    };
  } catch (err) {
    if (err instanceof ClientValidationError) {
      return { status: 400, body: { error: err.message } };
    }
    console.error('Checkout error:', err);
    return { status: 400, body: { error: 'Data pesanan tidak sah atau gagal diproses.' } };
  }
}

export async function handleNewsletterSubscribe(
  body: unknown,
  meta?: RequestMeta
): Promise<HandlerResult> {
  if (!isOriginAllowed(meta)) {
    return { status: 403, body: { error: 'Origin permintaan tidak dibenarkan.' } };
  }
  const limited = checkRateLimit('newsletter', meta?.ip, 10, 60_000);
  if (limited) return limited;

  try {
    const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const email = sanitizeText(data.email, 160).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { status: 400, body: { error: 'Sila masukkan alamat emel yang sah.' } };
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('newsletter_subscribers')
      .upsert({ email }, { onConflict: 'email', ignoreDuplicates: true });

    if (error) {
      console.error('Newsletter insert failed:', error.code, error.message);
      return { status: 500, body: { error: 'Gagal mendaftarkan emel buat masa ini.' } };
    }

    return { status: 200, body: { ok: true, subscribed: true, email } };
  } catch (err) {
    console.error('Newsletter handler error:', err);
    return { status: 500, body: { error: 'Gagal melanggan buletin.' } };
  }
}

export async function handleAdminListOrders(
  authHeader: string | null | undefined,
  meta?: RequestMeta
): Promise<HandlerResult> {
  const guard = await requireAdmin(authHeader, meta, 'admin-read');
  if (guard.error) return guard.error;

  try {
    const supabase = getSupabaseAdmin();
    const [ordersRes, subscribersRes] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200),
      supabase
        .from('newsletter_subscribers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
    ]);

    if (ordersRes.error) {
      console.error('Admin orders fetch error:', ordersRes.error.code, ordersRes.error.message);
      return { status: 500, body: { error: 'Gagal memuatkan senarai pesanan.' } };
    }

    const orders = ordersRes.data || [];
    const orderIds = orders.map((o) => o.order_id);
    let itemsByOrderId: Record<string, unknown[]> = {};

    if (orderIds.length > 0) {
      const itemsRes = await supabase.from('order_items').select('*').in('order_id', orderIds);
      if (!itemsRes.error && itemsRes.data) {
        itemsByOrderId = itemsRes.data.reduce<Record<string, unknown[]>>((acc, item) => {
          const key = String(item.order_id);
          if (!acc[key]) acc[key] = [];
          acc[key].push(item);
          return acc;
        }, {});
      }
    }

    const enrichedOrders = orders.map((order) => ({
      ...order,
      items: itemsByOrderId[String(order.order_id)] || [],
    }));

    return {
      status: 200,
      body: {
        orders: enrichedOrders,
        subscribers: subscribersRes.data || [],
      },
    };
  } catch (err) {
    console.error('Admin list error:', err);
    return { status: 500, body: { error: 'Gagal memuatkan data admin.' } };
  }
}

export async function handleAdminUpdateOrderStatus(
  body: unknown,
  authHeader: string | null | undefined,
  meta?: RequestMeta
): Promise<HandlerResult> {
  const guard = await requireAdmin(authHeader, meta, 'admin-write', 30);
  if (guard.error) return guard.error;

  try {
    const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const orderId = sanitizeText(data.orderId, 48);
    const status = sanitizeText(data.status, 32) as OrderStatus;

    if (!orderId) return { status: 400, body: { error: 'ID pesanan diperlukan.' } };
    if (!VALID_ORDER_STATUSES.includes(status)) {
      return { status: 400, body: { error: 'Status pesanan tidak sah.' } };
    }

    const supabase = getSupabaseAdmin();
    const { data: updated, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('order_id', orderId)
      .select('*')
      .single();

    if (error) {
      console.error('Admin order status update failed:', error.code, error.message);
      return { status: 400, body: { error: 'Pesanan tidak dijumpai atau gagal dikemas kini.' } };
    }

    if (status === 'confirmed' || status === 'completed') {
      await sendPaymentStatusUpdateNotification({
        orderId: String(updated.order_id),
        status: String(updated.status),
        totalBND: Number(updated.total_bnd || 0),
        gateway: String(updated.gateway || 'cod'),
        customerName: String(updated.customer_name || ''),
        customerPhone: String(updated.customer_phone || ''),
      });
    }

    return { status: 200, body: { order: updated } };
  } catch (err) {
    console.error('Admin update error:', err);
    return { status: 500, body: { error: 'Gagal mengemas kini status pesanan.' } };
  }
}

export async function handleAdminProducts(
  method: string,
  body: unknown,
  authHeader: string | null | undefined,
  meta?: RequestMeta
): Promise<HandlerResult> {
  const guard = await requireAdmin(authHeader, meta, 'admin-products', 60);
  if (guard.error) return guard.error;

  const supabase = getSupabaseAdmin();

  if (method === 'GET') {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) {
      console.error('Admin products list error:', error.message);
      return { status: 500, body: { error: 'Gagal memuatkan senarai produk.' } };
    }
    return { status: 200, body: { products: data || [] } };
  }

  if (method === 'POST' || method === 'PATCH') {
    const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const name = sanitizeText(raw.name, 140);
    const code = sanitizeText(raw.code, 40).toUpperCase();
    const priceBND = Number(raw.price_bnd);
    const originalPriceBND = raw.original_price_bnd ? Number(raw.original_price_bnd) : null;

    if (name.length < 2 || code.length < 2 || !Number.isFinite(priceBND) || priceBND <= 0) {
      return { status: 400, body: { error: 'Sila lengkapkan nama produk, SKU, dan harga BND yang sah.' } };
    }

    const sizeStocksRaw = (raw.size_stocks && typeof raw.size_stocks === 'object'
      ? raw.size_stocks
      : { M: 10 }) as Record<string, unknown>;
    const sizeStocks: Record<string, number> = {};
    let totalStock = 0;
    for (const [sz, qty] of Object.entries(sizeStocksRaw)) {
      const cleanSize = sanitizeText(sz, 24).toUpperCase();
      const parsedQty = Math.max(0, Math.floor(Number(qty) || 0));
      if (cleanSize) {
        sizeStocks[cleanSize] = parsedQty;
        totalStock += parsedQty;
      }
    }

    const colorsRaw = Array.isArray(raw.colors) ? raw.colors : [];
    const colors = colorsRaw
      .map((c) => {
        const obj = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
        return {
          name: sanitizeText(obj.name || 'Standard', 48),
          hex: /^#[0-9A-Fa-f]{6}$/.test(String(obj.hex || '')) ? String(obj.hex) : '#4A3B32',
        };
      })
      .filter((c) => c.name);

    const imageUrls = Array.isArray(raw.image_urls)
      ? raw.image_urls.map((u) => String(u).slice(0, 600000)).slice(0, 5)
      : [];

    const id = sanitizeText(raw.id, 64) || `umr-${Date.now().toString().slice(-6)}`;
    const record = {
      id,
      code,
      name,
      jp_name: sanitizeText(raw.jp_name, 120),
      category: sanitizeText(raw.category || 'muslimah', 40),
      subcategory: sanitizeText(raw.subcategory, 60),
      fabric: sanitizeText(raw.fabric, 80),
      fit_scale: sanitizeText(raw.fit_scale || 'Longgar Boxy', 60),
      price_bnd: priceBND,
      original_price_bnd: originalPriceBND && originalPriceBND > 0 ? originalPriceBND : null,
      tag: sanitizeText(raw.tag, 40) || null,
      gsm: raw.gsm ? Math.max(80, Math.min(800, Math.floor(Number(raw.gsm) || 240))) : null,
      description: sanitizeText(raw.description, 1500),
      malay_highlight: sanitizeText(raw.malay_highlight, 600),
      syariat_notes: sanitizeText(raw.syariat_notes, 400),
      fit_advice: sanitizeText(raw.fit_advice, 400),
      model_info: sanitizeText(raw.model_info, 300),
      colors: colors.length > 0 ? colors : [{ name: 'Earth Brown', hex: '#4A3B32' }],
      size_stocks: Object.keys(sizeStocks).length > 0 ? sizeStocks : { M: 10 },
      image_urls: imageUrls,
      graphic_type: sanitizeText(raw.graphic_type || 'blouse', 32),
      in_stock: totalStock > 0,
      updated_at: new Date().toISOString(),
    };

    const { data: saved, error } = await supabase
      .from('products')
      .upsert(record, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) {
      console.error('Admin product save error:', error.code, error.message);
      return { status: 400, body: { error: 'Gagal menyimpan produk. Pastikan kod SKU adalah unik.' } };
    }

    return { status: 200, body: { product: saved } };
  }

  if (method === 'DELETE') {
    const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const id = sanitizeText(raw.id, 64);
    if (!id) return { status: 400, body: { error: 'ID produk diperlukan.' } };
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      console.error('Admin product delete error:', error.message);
      return { status: 400, body: { error: 'Gagal memadam produk.' } };
    }
    return { status: 200, body: { deleted: true, id } };
  }

  return { status: 405, body: { error: 'Kaedah tidak disokong.' } };
}

export async function handleAdminPromos(
  method: string,
  body: unknown,
  authHeader: string | null | undefined,
  meta?: RequestMeta
): Promise<HandlerResult> {
  const guard = await requireAdmin(authHeader, meta, 'admin-promos', 60);
  if (guard.error) return guard.error;

  const supabase = getSupabaseAdmin();

  if (method === 'GET') {
    const { data, error } = await supabase
      .from('promos')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { status: 500, body: { error: 'Gagal memuatkan promosi.' } };
    return { status: 200, body: { promos: data || [] } };
  }

  if (method === 'POST' || method === 'PATCH') {
    const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const code = sanitizeText(raw.code, 32).toUpperCase().replace(/\s+/g, '');
    const title = sanitizeText(raw.title, 120);
    const discountType = raw.discount_type === 'percent' ? 'percent' : 'fixed';
    const discountValue = Number(raw.discount_value);
    const minSubtotal = Math.max(0, Number(raw.min_subtotal_bnd || 0));
    const isActive = raw.is_active !== false;

    if (code.length < 3 || !Number.isFinite(discountValue) || discountValue <= 0) {
      return { status: 400, body: { error: 'Kod promo dan nilai diskaun yang sah diperlukan.' } };
    }
    if (discountType === 'percent' && discountValue > 90) {
      return { status: 400, body: { error: 'Diskaun peratus maksimum ialah 90%.' } };
    }

    const { data: saved, error } = await supabase
      .from('promos')
      .upsert(
        {
          code,
          title: title || `Baucar ${code}`,
          discount_type: discountType,
          discount_value: discountValue,
          min_subtotal_bnd: minSubtotal,
          is_active: isActive,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'code' }
      )
      .select('*')
      .single();

    if (error) {
      console.error('Admin promo save error:', error.message);
      return { status: 400, body: { error: 'Gagal menyimpan kod promosi.' } };
    }
    return { status: 200, body: { promo: saved } };
  }

  if (method === 'DELETE') {
    const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const code = sanitizeText(raw.code, 32).toUpperCase();
    if (!code) return { status: 400, body: { error: 'Kod promo diperlukan.' } };
    const { error } = await supabase.from('promos').delete().eq('code', code);
    if (error) return { status: 400, body: { error: 'Gagal memadam kod promo.' } };
    return { status: 200, body: { deleted: true, code } };
  }

  return { status: 405, body: { error: 'Kaedah tidak disokong.' } };
}

export async function handleAdminInsights(
  method: string,
  body: unknown,
  authHeader: string | null | undefined,
  meta?: RequestMeta
): Promise<HandlerResult> {
  const guard = await requireAdmin(authHeader, meta, 'admin-insights', 30);
  if (guard.error) return guard.error;

  const supabase = getSupabaseAdmin();

  if (method === 'GET') {
    const { data, error } = await supabase
      .from('sales_insights')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) return { status: 500, body: { error: 'Gagal memuatkan arsip insight.' } };
    return { status: 200, body: { insights: data || [] } };
  }

  if (method === 'POST') {
    const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const periodLabel = sanitizeText(raw.period_label || '30 Hari Terakhir', 80);
    const scopeLabel = sanitizeText(raw.scope_label || 'Transaksi Disahkan', 80);
    const summaryText = sanitizeText(raw.summary_text, 2000);
    const improvementsText = sanitizeText(raw.improvements_text, 2000);
    const recommendationsText = sanitizeText(raw.recommendations_text, 2000);
    const metricsSnapshot =
      raw.metrics_snapshot && typeof raw.metrics_snapshot === 'object' ? raw.metrics_snapshot : {};

    if (!summaryText || !improvementsText || !recommendationsText) {
      return { status: 400, body: { error: 'Kandungan insight tidak lengkap.' } };
    }

    const { data: saved, error } = await supabase
      .from('sales_insights')
      .insert({
        period_label: periodLabel,
        scope_label: scopeLabel,
        summary_text: summaryText,
        improvements_text: improvementsText,
        recommendations_text: recommendationsText,
        metrics_snapshot: metricsSnapshot,
        created_by: guard.user!.id,
      })
      .select('*')
      .single();

    if (error) {
      console.error('Insight save error:', error.message);
      return { status: 400, body: { error: 'Gagal menyimpan insight laporan.' } };
    }
    return { status: 200, body: { insight: saved } };
  }

  if (method === 'DELETE') {
    const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const id = sanitizeText(raw.id, 64);
    if (!id) return { status: 400, body: { error: 'ID insight diperlukan.' } };
    const { error } = await supabase.from('sales_insights').delete().eq('id', id);
    if (error) return { status: 400, body: { error: 'Gagal memadam arsip insight.' } };
    return { status: 200, body: { deleted: true, id } };
  }

  return { status: 405, body: { error: 'Kaedah tidak disokong.' } };
}
