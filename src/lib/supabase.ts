import { createClient, type User } from '@supabase/supabase-js';
import type { ShippingOption } from '../data/catalogPrices';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase client env vars (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) are missing.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  default_address: string;
  preferred_shipping: ShippingOption;
  role: 'customer' | 'admin';
  created_at?: string;
  updated_at?: string;
}

export interface OrderItemRecord {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  size: string;
  color: string;
  quantity: number;
  unit_price_bnd: number;
  unit_price_in_currency: number;
}

export interface OrderRecord {
  id: string;
  user_id?: string | null;
  order_id: string;
  gateway: string;
  status: string;
  currency: string;
  subtotal_bnd: number;
  discount_bnd: number;
  shipping_fee_bnd: number;
  total_bnd: number;
  total_in_currency: number;
  applied_voucher_code: string | null;
  shipping_option: ShippingOption;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  created_at: string;
  items?: OrderItemRecord[];
}

export interface DbProductRecord {
  id: string;
  code: string;
  name: string;
  jp_name: string;
  category: string;
  subcategory: string;
  fabric: string;
  fit_scale: string;
  price_bnd: number;
  original_price_bnd: number | null;
  tag: string | null;
  gsm: number | null;
  description: string;
  malay_highlight: string;
  syariat_notes: string;
  fit_advice: string;
  model_info: string;
  colors: { name: string; hex: string }[];
  size_stocks: Record<string, number>;
  image_urls: string[];
  graphic_type: string;
  in_stock: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PromoRecord {
  code: string;
  title: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_subtotal_bnd: number;
  is_active: boolean;
  created_at?: string;
}

export interface SalesInsightRecord {
  id: string;
  period_label: string;
  scope_label: string;
  summary_text: string;
  improvements_text: string;
  recommendations_text: string;
  metrics_snapshot: Record<string, unknown>;
  created_at: string;
}

export function isAdminFromUser(user: User | null | undefined): boolean {
  return Boolean(user?.app_metadata && user.app_metadata.role === 'admin');
}
