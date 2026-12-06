import type { CurrencyCode } from '../utils/currency.js';
import { convertAmount } from '../utils/currency.js';

export interface CatalogPriceEntry {
  id: string;
  code: string;
  name: string;
  priceBND: number;
}

export const CATALOG_PRICES: CatalogPriceEntry[] = [
  { id: 'umr-01', code: 'UMR-SCL-01', name: 'Butter Scallop Modest Shirt', priceBND: 35 },
  { id: 'umr-02', code: 'UMR-KNT-02', name: 'Asymmetric Blush Modest Knitwear', priceBND: 42 },
  { id: 'umr-03', code: 'UMR-SKT-03', name: 'Espresso Pleated Modest Maxi Skirt', priceBND: 45 },
  { id: 'umr-04', code: 'UMR-HJB-04', name: 'Kyoto Garden Shawl & Bawal Labuh', priceBND: 20 },
  { id: 'umr-05', code: 'UMR-KRT-05', name: 'Longline Boxy Kurta Tee 300GSM', priceBND: 29 },
  { id: 'umr-06', code: 'UMR-PLT-06', name: 'Tokyo Pleated Loose-Fit Trousers', priceBND: 48 },
  { id: 'umr-07', code: 'UMR-NRG-07', name: 'Swiss Noragi Long Modest Outerwear', priceBND: 62 },
  { id: 'umr-08', code: 'UMR-BAG-08', name: 'Kanvas Everyday Modest Tote', priceBND: 24 },
];

export type ShippingOption = 'brunei-muara' | 'belait-temburong' | 'warehouse-pickup';

export interface OrderItemInput {
  id: string;
  size: string;
  color: string;
  quantity: number;
}

export interface ComputedOrderQuote {
  orderId: string;
  currency: CurrencyCode;
  subtotalBND: number;
  discountBND: number;
  shippingFeeBND: number;
  totalBND: number;
  totalInCurrency: number;
  appliedVoucherCode: string | null;
  lineItems: Array<{
    id: string;
    name: string;
    size: string;
    color: string;
    quantity: number;
    unitPriceBND: number;
    unitPriceInCurrency: number;
  }>;
}

export function computeOrderQuote(params: {
  items: OrderItemInput[];
  currency: CurrencyCode;
  shippingOption: ShippingOption;
  voucherCode?: string;
}): ComputedOrderQuote {
  const { items, currency, shippingOption, voucherCode } = params;

  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    throw new Error('Senarai produk dalam beg tidak sah.');
  }

  let subtotalBND = 0;
  const lineItems: ComputedOrderQuote['lineItems'] = [];

  for (const item of items) {
    const product = CATALOG_PRICES.find((p) => p.id === item.id);
    if (!product) {
      throw new Error(`Produk tidak dijumpai: ${String(item.id)}`);
    }
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new Error(`Kuantiti tidak sah untuk ${product.name}`);
    }
    subtotalBND += product.priceBND * qty;
    lineItems.push({
      id: product.id,
      name: product.name,
      size: String(item.size || 'M').slice(0, 24),
      color: String(item.color || 'Standard').slice(0, 32),
      quantity: qty,
      unitPriceBND: product.priceBND,
      unitPriceInCurrency: convertAmount(product.priceBND, currency),
    });
  }

  let discountBND = 0;
  let appliedVoucherCode: string | null = null;
  const normalizedCode = (voucherCode || '').trim().toUpperCase();

  if (normalizedCode === 'GENZ10') {
    discountBND = Math.round(subtotalBND * 0.1);
    appliedVoucherCode = 'GENZ10';
  } else if (normalizedCode === 'UMRANVIBES') {
    discountBND = Math.min(subtotalBND, 8);
    appliedVoucherCode = 'UMRANVIBES';
  } else if (normalizedCode === 'VIP5') {
    discountBND = Math.min(subtotalBND, 5);
    appliedVoucherCode = 'VIP5';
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
    throw new Error('Pilihan penghantaran tidak sah.');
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
