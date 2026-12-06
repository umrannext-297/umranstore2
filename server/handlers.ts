import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { computeOrderQuote } from '../src/data/catalogPrices.js';
import type { OrderItemInput, ShippingOption } from '../src/data/catalogPrices.js';
import type { CurrencyCode } from '../src/utils/currency.js';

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

function checkRateLimit(bucket: string, ip: string | null | undefined, maxRequests: number, windowMs: number): HandlerResult | null {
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
  if (!meta?.origin) return true; // Same-origin or server-to-server requests without Origin header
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
    },
  };
}

export function handleQuote(body: unknown, meta?: RequestMeta): HandlerResult {
  if (!isOriginAllowed(meta)) {
    return { status: 403, body: { error: 'Origin permintaan tidak dibenarkan.' } };
  }
  const limited = checkRateLimit('quote', meta?.ip, 60, 60_000);
  if (limited) return limited;

  try {
    const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const currency = sanitizeText(data.currency || 'BND', 8).toUpperCase() as CurrencyCode;
    if (!VALID_CURRENCIES.includes(currency)) {
      return { status: 400, body: { error: 'Mata wang tidak sah.' } };
    }
    const shippingOption = sanitizeText(data.shippingOption || 'brunei-muara', 32) as ShippingOption;
    const quote = computeOrderQuote({
      items: (Array.isArray(data.items) ? data.items : []) as OrderItemInput[],
      currency,
      shippingOption,
      voucherCode: data.voucherCode ? sanitizeText(data.voucherCode, 32) : undefined,
    });
    return { status: 200, body: quote as unknown as Record<string, unknown> };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengira jumlah pesanan.';
    return { status: 400, body: { error: message } };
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
    const quote = computeOrderQuote({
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

    return {
      status: 200,
      body: {
        confirmed: true,
        prototype: true,
        order: insertedOrder,
        quote,
      },
    };
  } catch (err) {
    if (err instanceof ClientValidationError) {
      return { status: 400, body: { error: err.message } };
    }
    const safeQuoteMessage =
      err instanceof Error && err.message.startsWith('Produk') ? err.message : null;
    if (safeQuoteMessage) {
      return { status: 400, body: { error: safeQuoteMessage } };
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
  if (!isOriginAllowed(meta)) {
    return { status: 403, body: { error: 'Origin permintaan tidak dibenarkan.' } };
  }
  const limited = checkRateLimit('admin-read', meta?.ip, 60, 60_000);
  if (limited) return limited;

  try {
    const auth = await requireAuthenticatedUser(authHeader);
    if (auth.error || !auth.user) {
      return auth.error!;
    }
    if (!isAdminUser(auth.user)) {
      return { status: 403, body: { error: 'Akses ditolak. Akaun admin diperlukan.' } };
    }

    const supabase = getSupabaseAdmin();
    const [ordersRes, subscribersRes] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
      supabase
        .from('newsletter_subscribers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    if (ordersRes.error) {
      console.error('Admin orders fetch error:', ordersRes.error.code, ordersRes.error.message);
      return { status: 500, body: { error: 'Gagal memuatkan senarai pesanan.' } };
    }

    const orders = ordersRes.data || [];
    const orderIds = orders.map((o) => o.order_id);
    let itemsByOrderId: Record<string, unknown[]> = {};

    if (orderIds.length > 0) {
      const itemsRes = await supabase
        .from('order_items')
        .select('*')
        .in('order_id', orderIds);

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
  if (!isOriginAllowed(meta)) {
    return { status: 403, body: { error: 'Origin permintaan tidak dibenarkan.' } };
  }
  const limited = checkRateLimit('admin-write', meta?.ip, 30, 60_000);
  if (limited) return limited;

  try {
    const auth = await requireAuthenticatedUser(authHeader);
    if (auth.error || !auth.user) {
      return auth.error!;
    }
    if (!isAdminUser(auth.user)) {
      return { status: 403, body: { error: 'Akses ditolak. Akaun admin diperlukan.' } };
    }

    const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const orderId = sanitizeText(data.orderId, 48);
    const status = sanitizeText(data.status, 32) as OrderStatus;

    if (!orderId) {
      return { status: 400, body: { error: 'ID pesanan diperlukan.' } };
    }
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

    return { status: 200, body: { order: updated } };
  } catch (err) {
    console.error('Admin update error:', err);
    return { status: 500, body: { error: 'Gagal mengemas kini status pesanan.' } };
  }
}
