import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  BarChart3,
  Package,
  Tag,
  Settings,
  Store,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Download,
  Sparkles,
  RefreshCw,
  Search,
  Check,
  ShieldCheck,
  Upload,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type {
  DbProductRecord,
  OrderRecord,
  PromoRecord,
  SalesInsightRecord,
} from '../lib/supabase';
import type { ShippingOption } from '../data/catalogPrices';
import { downloadSalesReportPdf } from '../utils/pdfReport';

export type AdminSection =
  | 'dashboard'
  | 'orders'
  | 'reports'
  | 'products'
  | 'promos'
  | 'account';

interface AdminConsoleProps {
  onBackToStore: () => void;
  onCatalogUpdated: () => void;
  onShowToast: (msg: string) => void;
}

interface SubscriberRecord {
  id: string;
  email: string;
  created_at: string;
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  'pending-cod': 'Menunggu COD',
  confirmed: 'Disahkan',
  processing: 'Diproses',
  shipped: 'Dihantar',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

const ORDER_STATUS_OPTIONS = [
  'pending-cod',
  'confirmed',
  'processing',
  'shipped',
  'completed',
  'cancelled',
] as const;

const CATEGORY_OPTIONS = [
  { value: 'muslimah', label: 'Muslimah' },
  { value: 'muslimin', label: 'Muslimin' },
  { value: 'unisex', label: 'Unisex' },
  { value: 'outerwear', label: 'Outerwear' },
  { value: 'hijab-aksesori', label: 'Hijab & Aksesori' },
];

type ReportPeriod = 'today' | '7d' | '30d' | 'month' | 'all' | 'custom';
type ReportScope = 'validated' | 'all';

const EMPTY_PRODUCT_FORM = {
  id: '',
  code: '',
  name: '',
  jp_name: '',
  category: 'muslimah',
  subcategory: 'Kemeja Modest',
  fabric: 'Cotton Poplin',
  fit_scale: 'Longgar Boxy',
  price_bnd: '35',
  original_price_bnd: '',
  tag: 'KOLEKSI BARU',
  gsm: '240',
  description: '',
  malay_highlight: '',
  syariat_notes: 'Labuh tutup pinggul · Kain tebal tidak jarang',
  fit_advice: 'Potongan relaxed modest.',
  model_info: 'Model 165cm memakai saiz M.',
  colorName: 'Butter Cream',
  colorHex: '#F3E398',
  sizeRows: [
    { size: 'S', stock: 10 },
    { size: 'M', stock: 10 },
    { size: 'L', stock: 8 },
  ],
  imageUrls: [] as string[],
  graphic_type: 'blouse',
};

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  onBackToStore,
  onCatalogUpdated,
  onShowToast,
}) => {
  const { user, session, profile, signOut, saveProfile, signInWithGoogle } = useAuth();
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core Data
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);
  const [products, setProducts] = useState<DbProductRecord[]>([]);
  const [promos, setPromos] = useState<PromoRecord[]>([]);
  const [insights, setInsights] = useState<SalesInsightRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [apiError, setApiError] = useState('');

  // Orders filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Reports & Insights
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [reportScope, setReportScope] = useState<ReportScope>('validated');
  const [activeInsight, setActiveInsight] = useState<{
    summary_text: string;
    improvements_text: string;
    recommendations_text: string;
    savedId?: string;
  } | null>(null);
  const [savingInsight, setSavingInsight] = useState(false);

  // Products editor
  const [editingProduct, setEditingProduct] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);

  // Promos editor
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent');
  const [promoValue, setPromoValue] = useState('10');
  const [promoMin, setPromoMin] = useState('0');
  const [savingPromo, setSavingPromo] = useState(false);

  // Account settings
  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminAddress, setAdminAddress] = useState('');
  const [adminShipping, setAdminShipping] = useState<ShippingOption>('brunei-muara');
  const [savingAccount, setSavingAccount] = useState(false);

  useEffect(() => {
    if (profile) {
      setAdminName(profile.full_name || 'Ismail Jamil');
      setAdminPhone(profile.phone || '');
      setAdminAddress(profile.default_address || '');
      setAdminShipping(profile.preferred_shipping || 'brunei-muara');
    }
  }, [profile]);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session?.access_token || ''}`,
    }),
    [session?.access_token]
  );

  const loadAllAdminData = useCallback(async () => {
    if (!session?.access_token) return;
    setLoadingData(true);
    setApiError('');
    try {
      const [ordersRes, productsRes, promosRes, insightsRes] = await Promise.all([
        fetch('/api/admin/orders', { headers: authHeaders }),
        fetch('/api/admin/products', { headers: authHeaders }),
        fetch('/api/admin/promos', { headers: authHeaders }),
        fetch('/api/admin/insights', { headers: authHeaders }),
      ]);

      const ordersJson = (await ordersRes.json()) as {
        orders?: OrderRecord[];
        subscribers?: SubscriberRecord[];
        error?: string;
      };
      const productsJson = (await productsRes.json()) as {
        products?: DbProductRecord[];
      };
      const promosJson = (await promosRes.json()) as { promos?: PromoRecord[] };
      const insightsJson = (await insightsRes.json()) as { insights?: SalesInsightRecord[] };

      if (!ordersRes.ok) {
        setApiError(ordersJson.error || 'Gagal memuatkan data admin.');
      } else {
        setOrders(ordersJson.orders || []);
        setSubscribers(ordersJson.subscribers || []);
      }

      if (productsRes.ok) setProducts(productsJson.products || []);
      if (promosRes.ok) setPromos(promosJson.promos || []);
      if (insightsRes.ok) setInsights(insightsJson.insights || []);
    } catch {
      setApiError('Ralat rangkaian semasa memuatkan Konsol Admin.');
    } finally {
      setLoadingData(false);
    }
  }, [authHeaders, session?.access_token]);

  useEffect(() => {
    void loadAllAdminData();
  }, [loadAllAdminData]);

  // --- Orders Logic ---
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) return false;
      if (orderSearch.trim()) {
        const q = orderSearch.trim().toLowerCase();
        const hay = `${order.order_id} ${order.customer_name} ${order.customer_phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const handleStatusChange = async (orderId: string, nextStatus: string) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ orderId, status: nextStatus }),
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (res.ok && data.order) {
        setOrders((prev) =>
          prev.map((o) => (o.order_id === orderId ? { ...o, status: data.order!.status } : o))
        );
        onShowToast(`Status ${orderId} dikemas kini ke ${ORDER_STATUS_LABELS[nextStatus] || nextStatus}.`);
      } else {
        setApiError(data.error || 'Gagal mengemas kini status.');
      }
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // --- Reporting & Analytics ---
  const periodLabel = useMemo(() => {
    switch (reportPeriod) {
      case 'today':
        return 'Hari Ini';
      case '7d':
        return '7 Hari Terakhir';
      case '30d':
        return '30 Hari Terakhir';
      case 'month':
        return 'Bulan Ini';
      case 'custom':
        return `${customStart || '...'} hingga ${customEnd || '...'}`;
      default:
        return 'Semua Masa';
    }
  }, [reportPeriod, customStart, customEnd]);

  const periodFilteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter((order) => {
      const created = new Date(order.created_at);
      if (reportPeriod === 'today') {
        return created.toDateString() === now.toDateString();
      }
      if (reportPeriod === '7d') {
        return now.getTime() - created.getTime() <= 7 * 86_400_000;
      }
      if (reportPeriod === '30d') {
        return now.getTime() - created.getTime() <= 30 * 86_400_000;
      }
      if (reportPeriod === 'month') {
        return (
          created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear()
        );
      }
      if (reportPeriod === 'custom') {
        if (customStart && created < new Date(customStart)) return false;
        if (customEnd) {
          const endDate = new Date(customEnd);
          endDate.setHours(23, 59, 59, 999);
          if (created > endDate) return false;
        }
      }
      return true;
    });
  }, [orders, reportPeriod, customStart, customEnd]);

  const reportMetrics = useMemo(() => {
    const validatedStatuses = new Set(['confirmed', 'processing', 'shipped', 'completed']);
    const validatedOrders = periodFilteredOrders.filter((o) => validatedStatuses.has(o.status));
    const pendingOrders = periodFilteredOrders.filter((o) => o.status === 'pending-cod');
    const cancelledOrders = periodFilteredOrders.filter((o) => o.status === 'cancelled');

    const activeOrders = reportScope === 'validated' ? validatedOrders : periodFilteredOrders;
    const netRevenueBND = activeOrders.reduce((s, o) => s + Number(o.total_bnd || 0), 0);
    const totalUnitsSold = activeOrders.reduce(
      (s, o) => s + (o.items || []).reduce((acc, item) => acc + Number(item.quantity || 0), 0),
      0
    );
    const aovBND = activeOrders.length > 0 ? netRevenueBND / activeOrders.length : 0;
    const nonCancelledCount = periodFilteredOrders.length - cancelledOrders.length;
    const successRatePct =
      periodFilteredOrders.length > 0
        ? Math.round((nonCancelledCount / periodFilteredOrders.length) * 100)
        : 100;
    const pendingRevenueBND = pendingOrders.reduce((s, o) => s + Number(o.total_bnd || 0), 0);
    const totalDiscountBND = activeOrders.reduce((s, o) => s + Number(o.discount_bnd || 0), 0);
    const totalShippingBND = activeOrders.reduce((s, o) => s + Number(o.shipping_fee_bnd || 0), 0);

    // Category Breakdown
    const productCatById = new Map<string, string>();
    for (const p of products) {
      productCatById.set(p.id, p.category);
    }

    const catStats: Record<string, { units: number; revenueBND: number }> = {
      Muslimah: { units: 0, revenueBND: 0 },
      Muslimin: { units: 0, revenueBND: 0 },
      Unisex: { units: 0, revenueBND: 0 },
      Outerwear: { units: 0, revenueBND: 0 },
      'Hijab & Aksesori': { units: 0, revenueBND: 0 },
    };

    for (const o of activeOrders) {
      for (const item of o.items || []) {
        const rawCat = productCatById.get(item.product_id) || 'muslimah';
        const label =
          CATEGORY_OPTIONS.find((c) => c.value === rawCat)?.label || 'Muslimah';
        if (!catStats[label]) catStats[label] = { units: 0, revenueBND: 0 };
        catStats[label].units += Number(item.quantity || 0);
        catStats[label].revenueBND +=
          Number(item.unit_price_bnd || 0) * Number(item.quantity || 0);
      }
    }

    const totalCatRevenue = Object.values(catStats).reduce((s, c) => s + c.revenueBND, 0);
    const categoryBreakdown = Object.entries(catStats).map(([category, st]) => ({
      category,
      units: st.units,
      revenueBND: st.revenueBND,
      sharePct: totalCatRevenue > 0 ? Math.round((st.revenueBND / totalCatRevenue) * 100) : 0,
    }));

    // Shipping / Area Breakdown
    const areaLabels: Record<string, string> = {
      'brunei-muara': 'Runner Brunei-Muara / Tutong',
      'belait-temburong': 'Kurier Kuala Belait / Temburong',
      'warehouse-pickup': 'Ambil Sendiri Warehouse Beribi',
    };
    const areaMap = new Map<string, { orderCount: number; revenueBND: number }>();
    for (const key of Object.keys(areaLabels)) {
      areaMap.set(key, { orderCount: 0, revenueBND: 0 });
    }
    for (const o of activeOrders) {
      const k = o.shipping_option || 'brunei-muara';
      const cur = areaMap.get(k) || { orderCount: 0, revenueBND: 0 };
      cur.orderCount += 1;
      cur.revenueBND += Number(o.total_bnd || 0);
      areaMap.set(k, cur);
    }
    const areaBreakdown = Array.from(areaMap.entries()).map(([k, v]) => ({
      area: areaLabels[k] || k,
      orderCount: v.orderCount,
      revenueBND: v.revenueBND,
    }));

    return {
      netRevenueBND,
      validatedCount: activeOrders.length,
      aovBND,
      totalUnitsSold,
      successRatePct,
      cancelledCount: cancelledOrders.length,
      pendingRevenueBND,
      pendingCount: pendingOrders.length,
      totalDiscountBND,
      totalShippingBND,
      categoryBreakdown,
      areaBreakdown,
    };
  }, [periodFilteredOrders, reportScope, products]);

  const handleGenerateInsight = () => {
    const topCategory = [...reportMetrics.categoryBreakdown].sort(
      (a, b) => b.revenueBND - a.revenueBND
    )[0];
    const lowStockProducts = products.filter((p) => {
      const total = Object.values(p.size_stocks || {}).reduce((a, b) => a + Number(b || 0), 0);
      return total <= 8;
    });

    const summaryText =
      reportMetrics.validatedCount === 0
        ? `1. Dalam tempoh ${periodLabel}, belum ada transaksi disahkan yang direkodkan. Terdapat ${reportMetrics.pendingCount} pesanan menunggu COD bernilai BND ${reportMetrics.pendingRevenueBND.toFixed(2)}.\n2. Katalog aktif mempunyai ${products.length} SKU modest wear sedia dijual dengan ${subscribers.length} pelanggan berdaftar pada VIP Drop Alerts.`
        : `1. Kadar kejayaan pembayaran mencapai ${reportMetrics.successRatePct}% dengan hasil bersih sebanyak BND ${reportMetrics.netRevenueBND.toFixed(2)} daripada ${reportMetrics.validatedCount} transaksi (${reportMetrics.totalUnitsSold} unit terjual, AOV BND ${reportMetrics.aovBND.toFixed(2)}).\n2. Kategori ${topCategory?.category || 'Muslimah'} menjadi penyumbang utama hasil dengan nilai BND ${(topCategory?.revenueBND || 0).toFixed(2)} (${topCategory?.sharePct || 0}%).`;

    const improvementsText =
      `1. Terdapat potensi hasil tertunda (COD/menunggu pengesahan) sebanyak BND ${reportMetrics.pendingRevenueBND.toFixed(2)} daripada ${reportMetrics.pendingCount} pesanan yang perlu disahkan segera.\n2. ${lowStockProducts.length} produk mempunyai baki stok keseluruhan rendah (${lowStockProducts.map((p) => p.code).slice(0, 4).join(', ') || 'semua stok mencukupi'}) yang berisiko kehabisan saiz popular.`;

    const recommendationsText =
      `1. Lakukan susulan pantas melalui WhatsApp kepada pelanggan berstatus "Menunggu COD" untuk mengesahkan slot penghantaran runner dari gudang Beribi.\n2. Gabungkan promosi kod baucar aktif (${promos.filter((p) => p.is_active).map((p) => p.code).slice(0, 3).join(', ') || 'GENZ10'}) bersama kempen VIP Drop Alerts (${subscribers.length} emel) bagi meningkatkan AOV melebihi BND 50 untuk kelayakan penghantaran percuma Brunei-Muara.\n3. Tambah semula stok saiz M dan L bagi item terlaris dan hasilkan kandungan Fit Check baharu untuk koleksi Muslimah & Muslimin.`;

    setActiveInsight({
      summary_text: summaryText,
      improvements_text: improvementsText,
      recommendations_text: recommendationsText,
    });
    onShowToast('Insight & strategi jualan berjaya dijana.');
  };

  const handleSaveInsightToArchive = async () => {
    if (!activeInsight) return;
    setSavingInsight(true);
    try {
      const res = await fetch('/api/admin/insights', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          period_label: periodLabel,
          scope_label:
            reportScope === 'validated' ? 'Hanya Transaksi Disahkan' : 'Semua Transaksi',
          summary_text: activeInsight.summary_text,
          improvements_text: activeInsight.improvements_text,
          recommendations_text: activeInsight.recommendations_text,
          metrics_snapshot: {
            netRevenueBND: reportMetrics.netRevenueBND,
            validatedCount: reportMetrics.validatedCount,
          },
        }),
      });
      const data = (await res.json()) as { insight?: SalesInsightRecord; error?: string };
      if (res.ok && data.insight) {
        setInsights((prev) => [data.insight!, ...prev]);
        setActiveInsight((prev) => (prev ? { ...prev, savedId: data.insight!.id } : null));
        onShowToast('Insight disimpan ke dalam Arsip Laporan.');
      } else {
        setApiError(data.error || 'Gagal menyimpan insight.');
      }
    } finally {
      setSavingInsight(false);
    }
  };

  const handleDownloadPdf = () => {
    downloadSalesReportPdf({
      adminName: profile?.full_name || user?.email || 'Admin UmranStore',
      adminEmail: user?.email || 'umrannext@gmail.com',
      periodLabel,
      scopeLabel: reportScope === 'validated' ? 'Hanya Transaksi Disahkan' : 'Semua Transaksi',
      metrics: {
        netRevenueBND: reportMetrics.netRevenueBND,
        validatedCount: reportMetrics.validatedCount,
        aovBND: reportMetrics.aovBND,
        totalUnitsSold: reportMetrics.totalUnitsSold,
        successRatePct: reportMetrics.successRatePct,
        cancelledCount: reportMetrics.cancelledCount,
        pendingRevenueBND: reportMetrics.pendingRevenueBND,
        pendingCount: reportMetrics.pendingCount,
        totalDiscountBND: reportMetrics.totalDiscountBND,
        totalShippingBND: reportMetrics.totalShippingBND,
      },
      categoryBreakdown: reportMetrics.categoryBreakdown,
      areaBreakdown: reportMetrics.areaBreakdown,
      insight: activeInsight,
    });
    onShowToast('Laporan PDF (BND) sedang dimuat turun.');
  };

  // --- Products Editor ---
  const startNewProduct = () => {
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      code: `UMR-NEW-${Math.floor(10 + Math.random() * 89)}`,
    });
    setEditingProduct(true);
  };

  const startEditProduct = (p: DbProductRecord) => {
    const firstColor = p.colors?.[0] || { name: 'Earth Brown', hex: '#4A3B32' };
    const sizeRows = Object.entries(p.size_stocks || {}).map(([size, stock]) => ({
      size,
      stock: Number(stock || 0),
    }));
    setProductForm({
      id: p.id,
      code: p.code,
      name: p.name,
      jp_name: p.jp_name || '',
      category: p.category || 'muslimah',
      subcategory: p.subcategory || '',
      fabric: p.fabric || '',
      fit_scale: p.fit_scale || 'Longgar Boxy',
      price_bnd: String(p.price_bnd),
      original_price_bnd: p.original_price_bnd ? String(p.original_price_bnd) : '',
      tag: p.tag || '',
      gsm: p.gsm ? String(p.gsm) : '',
      description: p.description || '',
      malay_highlight: p.malay_highlight || '',
      syariat_notes: p.syariat_notes || '',
      fit_advice: p.fit_advice || '',
      model_info: p.model_info || '',
      colorName: firstColor.name,
      colorHex: firstColor.hex,
      sizeRows: sizeRows.length > 0 ? sizeRows : [{ size: 'M', stock: 10 }],
      imageUrls: Array.isArray(p.image_urls) ? p.image_urls : [],
      graphic_type: p.graphic_type || 'blouse',
    });
    setEditingProduct(true);
  };

  const handleProductImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const nextUrls: string[] = [...productForm.imageUrls];
    for (const file of Array.from(files).slice(0, 4)) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const maxDim = 720;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/webp', 0.8));
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });
      nextUrls.push(dataUrl);
    }
    setProductForm((prev) => ({ ...prev, imageUrls: nextUrls.slice(0, 4) }));
  };

  const handleGenerateDescription = () => {
    const sizesStr = productForm.sizeRows.map((r) => r.size).join(', ');
    const generated = `${productForm.name || 'Koleksi Modest UmranStore'} direka dengan potongan ${productForm.fit_scale.toLowerCase()} yang sopan dan kemas mengikut gaya minimalis Swiss-Jepun. Menggunakan fabrik ${productForm.fabric || 'berkualiti tinggi'} (${productForm.gsm || '240'}GSM) yang sejuk serta tidak jarang.\n\nTersedia dalam saiz ${sizesStr || 'S, M, L'} pada harga BND ${productForm.price_bnd || '35'}. Sebagai rujukan, ${productForm.model_info || 'potongan longgar selesa dipakai harian atau ke majlis santai.'}`;
    setProductForm((prev) => ({ ...prev, description: generated }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setApiError('');
    try {
      const sizeStocks: Record<string, number> = {};
      for (const row of productForm.sizeRows) {
        if (row.size.trim()) {
          sizeStocks[row.size.trim().toUpperCase()] = Math.max(0, Number(row.stock) || 0);
        }
      }

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          id: productForm.id || undefined,
          code: productForm.code,
          name: productForm.name,
          jp_name: productForm.jp_name,
          category: productForm.category,
          subcategory: productForm.subcategory,
          fabric: productForm.fabric,
          fit_scale: productForm.fit_scale,
          price_bnd: Number(productForm.price_bnd),
          original_price_bnd: productForm.original_price_bnd
            ? Number(productForm.original_price_bnd)
            : null,
          tag: productForm.tag,
          gsm: productForm.gsm ? Number(productForm.gsm) : null,
          description: productForm.description,
          malay_highlight: productForm.malay_highlight,
          syariat_notes: productForm.syariat_notes,
          fit_advice: productForm.fit_advice,
          model_info: productForm.model_info,
          colors: [{ name: productForm.colorName, hex: productForm.colorHex }],
          size_stocks: sizeStocks,
          image_urls: productForm.imageUrls,
          graphic_type: productForm.graphic_type,
        }),
      });
      const data = (await res.json()) as { product?: DbProductRecord; error?: string };
      if (!res.ok || !data.product) {
        setApiError(data.error || 'Gagal menyimpan produk.');
        return;
      }
      await loadAllAdminData();
      onCatalogUpdated();
      setEditingProduct(false);
      onShowToast(`Produk ${data.product.name} berjaya disimpan.`);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Padam produk "${name}" daripada inventori?`)) return;
    const res = await fetch('/api/admin/products', {
      method: 'DELETE',
      headers: authHeaders,
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      onCatalogUpdated();
      onShowToast(`Produk ${name} dipadam.`);
    }
  };

  // --- Promos ---
  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPromo(true);
    try {
      const res = await fetch('/api/admin/promos', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          code: promoCode,
          title: promoTitle,
          discount_type: promoType,
          discount_value: Number(promoValue),
          min_subtotal_bnd: Number(promoMin || 0),
          is_active: true,
        }),
      });
      const data = (await res.json()) as { promo?: PromoRecord; error?: string };
      if (res.ok && data.promo) {
        await loadAllAdminData();
        setPromoCode('');
        setPromoTitle('');
        onShowToast(`Kod promosi ${data.promo.code} disimpan.`);
      } else {
        setApiError(data.error || 'Gagal menyimpan promosi.');
      }
    } finally {
      setSavingPromo(false);
    }
  };

  const handleTogglePromo = async (p: PromoRecord) => {
    const res = await fetch('/api/admin/promos', {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ ...p, is_active: !p.is_active }),
    });
    if (res.ok) {
      await loadAllAdminData();
      onShowToast(`Status baucar ${p.code} dikemas kini.`);
    }
  };

  const handleDeletePromo = async (code: string) => {
    const res = await fetch('/api/admin/promos', {
      method: 'DELETE',
      headers: authHeaders,
      body: JSON.stringify({ code }),
    });
    if (res.ok) {
      setPromos((prev) => prev.filter((p) => p.code !== code));
      onShowToast(`Baucar ${code} dipadam.`);
    }
  };

  // --- Account Save ---
  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const res = await saveProfile({
        full_name: adminName,
        phone: adminPhone,
        default_address: adminAddress,
        preferred_shipping: adminShipping,
      });
      if (res.error) {
        setApiError(res.error);
      } else {
        onShowToast('Profil pentadbir berjaya disimpan.');
      }
    } finally {
      setSavingAccount(false);
    }
  };

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'PAPAN UTAMA', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: 'PESANAN', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'reports', label: 'LAPORAN JUALAN', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'products', label: 'PRODUK & INVENTORI', icon: <Package className="w-4 h-4" /> },
    { id: 'promos', label: 'PROMOSI & BAUCAR', icon: <Tag className="w-4 h-4" /> },
    { id: 'account', label: 'PENGATURAN AKAUN', icon: <Settings className="w-4 h-4" /> },
  ];

  const totalAllRevenueBND = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + Number(o.total_bnd || 0), 0);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#181715] flex flex-col lg:flex-row font-sans">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between px-5 py-3.5 bg-white border-b border-[#181715]/15 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#181715] text-[#FAF9F6] flex items-center justify-center font-black text-xs">
            US
          </div>
          <div>
            <div className="text-sm font-black tracking-tight uppercase">UMRANSTORE</div>
            <div className="text-[9px] font-mono-code text-[#4A3B32]/70 uppercase">KONSOL ADMIN</div>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 border border-[#181715]/20 cursor-pointer"
          aria-label="Menu Admin"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {/* Left Sidebar (matching UrbanStore Admin Console layout) */}
      <aside
        className={`${
          mobileMenuOpen ? 'flex' : 'hidden'
        } lg:flex flex-col justify-between w-full lg:w-64 shrink-0 bg-white border-r border-[#181715]/12 p-5 lg:min-h-screen lg:sticky lg:top-0 lg:h-screen z-30`}
      >
        <div className="space-y-6">
          <div className="hidden lg:flex items-center gap-3 pb-4 border-b border-[#181715]/10">
            <div className="w-9 h-9 rounded-full bg-[#181715] text-[#FAF9F6] flex items-center justify-center font-black text-xs tracking-tighter">
              US
            </div>
            <div>
              <div className="text-base font-black tracking-tight uppercase leading-none">
                UMRANSTORE
              </div>
              <div className="text-[10px] font-mono-code text-[#4A3B32]/70 uppercase tracking-widest mt-1">
                KONSOL ADMIN
              </div>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setSection(item.id);
                    setEditingProduct(false);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-[11px] font-mono-code font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    active
                      ? 'bg-[#181715] text-[#FAF9F6] shadow-sm'
                      : 'text-[#4A3B32] hover:bg-[#F3EFEA] hover:text-[#181715]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Admin User & Storefront Switcher */}
        <div className="pt-5 border-t border-[#181715]/12 space-y-2.5 mt-6">
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-full bg-[#181715] text-[#F3E398] flex items-center justify-center font-bold text-xs shrink-0">
              {(profile?.full_name || 'IJ')
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#181715] truncate">
                {profile?.full_name || 'Ismail Jamil'}
              </div>
              <div className="text-[10px] font-mono-code text-[#4A3B32]/70 truncate">
                {user?.email}
              </div>
            </div>
          </div>

          <button
            onClick={onBackToStore}
            className="w-full py-2 px-3 border border-[#181715]/25 rounded-full text-[11px] font-mono-code font-bold uppercase text-[#181715] hover:bg-[#F3EFEA] transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Lihat Kedai</span>
          </button>

          <button
            onClick={async () => {
              await signOut();
              onBackToStore();
            }}
            className="w-full py-2 px-3 border border-red-200 rounded-full text-[11px] font-mono-code font-bold uppercase text-red-700 hover:bg-red-50 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="bg-white/90 backdrop-blur-sm border-b border-[#181715]/10 px-6 lg:px-10 py-4 flex items-center justify-between gap-4">
          <div className="text-[11px] font-mono-code text-[#4A3B32]/75 uppercase tracking-widest">
            OPERASI KEDAI &amp; PENGURUSAN INVENTORI · BRUNEI (BND)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => void loadAllAdminData()}
              className="px-3 py-1.5 border border-[#181715]/20 rounded-full text-[11px] font-mono-code font-bold uppercase hover:bg-[#F3EFEA] cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3 h-3 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Segar Semula</span>
            </button>
            <button
              onClick={onBackToStore}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#181715] text-[#FAF9F6] rounded-full text-[11px] font-mono-code font-bold uppercase hover:bg-[#3B2F28] cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Storefront</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-10 max-w-6xl w-full mx-auto space-y-6">
          {apiError && (
            <div className="p-3 bg-red-50 border border-red-300 text-red-800 text-xs font-mono-code">
              {apiError}
            </div>
          )}

          {/* 1. PAPAN UTAMA (DASHBOARD) */}
          {section === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black tracking-tight uppercase">
                  Papan Utama Konsol Admin
                </h1>
                <p className="text-xs font-mono-code text-[#4A3B32]/75 mt-1">
                  Ringkasan operasi semasa UmranStore dalam mata wang Dolar Brunei (BND).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#181715]/15 p-5 space-y-1">
                  <span className="text-[10px] font-mono-code uppercase text-[#4A3B32]/70">
                    Jumlah Jualan (BND)
                  </span>
                  <div className="text-2xl font-black tabular-nums">
                    BND {totalAllRevenueBND.toFixed(2)}
                  </div>
                  <span className="text-[11px] font-mono-code text-[#485E4B]">
                    {orders.length} jumlah pesanan
                  </span>
                </div>

                <div className="bg-white border border-[#181715]/15 p-5 space-y-1">
                  <span className="text-[10px] font-mono-code uppercase text-[#4A3B32]/70">
                    Menunggu Pengesahan / COD
                  </span>
                  <div className="text-2xl font-black tabular-nums">
                    {orders.filter((o) => o.status === 'pending-cod').length}
                  </div>
                  <span className="text-[11px] font-mono-code text-[#4A3B32]">
                    Perlu tindakan runner
                  </span>
                </div>

                <div className="bg-white border border-[#181715]/15 p-5 space-y-1">
                  <span className="text-[10px] font-mono-code uppercase text-[#4A3B32]/70">
                    Produk Aktif
                  </span>
                  <div className="text-2xl font-black tabular-nums">{products.length} SKU</div>
                  <span className="text-[11px] font-mono-code text-[#4A3B32]">
                    {promos.filter((p) => p.is_active).length} baucar aktif
                  </span>
                </div>

                <div className="bg-white border border-[#181715]/15 p-5 space-y-1">
                  <span className="text-[10px] font-mono-code uppercase text-[#4A3B32]/70">
                    Pelanggan VIP Alerts
                  </span>
                  <div className="text-2xl font-black tabular-nums">{subscribers.length}</div>
                  <span className="text-[11px] font-mono-code text-[#4A3B32]">
                    Langganan emel aktif
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white border border-[#181715]/15 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black uppercase">Pesanan Terkini</h2>
                    <button
                      onClick={() => setSection('orders')}
                      className="text-[11px] font-mono-code underline cursor-pointer text-[#4A3B32]"
                    >
                      Lihat Semua →
                    </button>
                  </div>

                  {orders.length === 0 ? (
                    <div className="p-6 bg-[#FAF9F6] border border-[#181715]/10 text-xs font-mono-code text-[#4A3B32]">
                      Belum ada pesanan direkodkan lagi.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#181715]/10 text-xs font-mono-code">
                      {orders.slice(0, 5).map((o) => (
                        <div key={o.id} className="py-3 flex items-center justify-between gap-3">
                          <div>
                            <strong className="text-[#181715]">{o.order_id}</strong>
                            <span className="block text-[11px] text-[#4A3B32]/75">
                              {o.customer_name} · {o.customer_phone}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="font-bold tabular-nums block">
                              BND {Number(o.total_bnd).toFixed(2)}
                            </span>
                            <span className="inline-block px-2 py-0.5 bg-[#F3EFEA] text-[10px] uppercase mt-0.5">
                              {ORDER_STATUS_LABELS[o.status] || o.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#181715]/15 p-5 space-y-4">
                  <h2 className="text-sm font-black uppercase">Tindakan Pantas</h2>
                  <div className="space-y-2.5 text-xs font-mono-code">
                    <button
                      onClick={() => {
                        setSection('products');
                        startNewProduct();
                      }}
                      className="w-full py-2.5 px-4 bg-[#181715] text-[#FAF9F6] font-bold uppercase rounded-full cursor-pointer hover:bg-[#3B2F28] flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Produk Baharu</span>
                    </button>
                    <button
                      onClick={() => setSection('reports')}
                      className="w-full py-2.5 px-4 bg-[#F3E398] text-[#181715] border border-[#181715] font-bold uppercase rounded-full cursor-pointer hover:bg-[#EBDA82] flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>Laporan &amp; Muat Turun PDF</span>
                    </button>
                    <button
                      onClick={() => setSection('promos')}
                      className="w-full py-2.5 px-4 border border-[#181715]/25 text-[#181715] font-bold uppercase rounded-full cursor-pointer hover:bg-[#F3EFEA]"
                    >
                      Urus Baucar Diskaun
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. PESANAN (ORDERS) */}
          {section === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-black uppercase">Pengurusan Pesanan</h1>
                  <p className="text-xs font-mono-code text-[#4A3B32]/75">
                    Semak butiran penghantaran dan kemas kini status pesanan pelanggan.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-[#4A3B32]/60" />
                  <input
                    type="text"
                    placeholder="Cari Order ID / Nama..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-[#181715]/20 rounded-full text-xs font-mono-code focus:border-[#181715] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] font-mono-code">
                {(['all', ...ORDER_STATUS_OPTIONS] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3.5 py-1.5 rounded-full uppercase font-bold cursor-pointer border ${
                      orderStatusFilter === st
                        ? 'bg-[#181715] text-[#FAF9F6] border-[#181715]'
                        : 'bg-white text-[#4A3B32] border-[#181715]/15 hover:bg-[#F3EFEA]'
                    }`}
                  >
                    {st === 'all' ? 'Semua' : ORDER_STATUS_LABELS[st] || st}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="p-8 bg-white border border-[#181715]/15 text-center text-xs font-mono-code text-[#4A3B32]">
                  Tiada pesanan yang sepadan dengan penapis semasa.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white border border-[#181715]/15 p-5 space-y-3 text-xs font-mono-code"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181715]/10 pb-3">
                        <div>
                          <div className="font-bold text-sm text-[#181715]">{order.order_id}</div>
                          <div className="text-[11px] text-[#4A3B32]/75">
                            {new Date(order.created_at).toLocaleString('ms-MY')} ·{' '}
                            {order.customer_name} ({order.customer_phone})
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <select
                            value={order.status}
                            disabled={updatingOrderId === order.order_id}
                            onChange={(e) => void handleStatusChange(order.order_id, e.target.value)}
                            className="px-3 py-1.5 bg-[#FAF9F6] border border-[#181715] rounded-full text-[11px] font-bold uppercase cursor-pointer"
                          >
                            {ORDER_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_LABELS[st] || st}
                              </option>
                            ))}
                          </select>
                          <div className="text-right">
                            <span className="text-sm font-black tabular-nums">
                              BND {Number(order.total_bnd).toFixed(2)}
                            </span>
                            <span className="block text-[10px] text-[#4A3B32]/70 uppercase">
                              {order.gateway}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-[11px] text-[#4A3B32]">
                        <span>Serahan: {order.shipping_option}</span>
                        {order.customer_address && (
                          <span className="block">Alamat: {order.customer_address}</span>
                        )}
                      </div>

                      {order.items && order.items.length > 0 && (
                        <ul className="space-y-1 text-[11px] bg-[#FAF9F6] p-3 border border-[#181715]/10">
                          {order.items.map((item) => (
                            <li key={item.id} className="flex justify-between">
                              <span>
                                {item.quantity}x {item.product_name} ({item.size}, {item.color})
                              </span>
                              <span className="tabular-nums font-bold">
                                BND {(Number(item.unit_price_bnd) * item.quantity).toFixed(2)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. LAPORAN JUALAN + INSIGHTS + PDF */}
          {section === 'reports' && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black uppercase">Laporan Jualan &amp; Insights</h1>
                  <p className="text-xs font-mono-code text-[#4A3B32]/75">
                    Tempoh aktif: <strong>{periodLabel}</strong> · Mata wang utama: <strong>BND</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-xs font-mono-code">
                  <button
                    onClick={handleGenerateInsight}
                    className="px-4 py-2.5 bg-white border border-[#181715] rounded-full font-bold uppercase hover:bg-[#F3EFEA] cursor-pointer flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#4A3B32]" />
                    <span>Jana Insight &amp; Strategi</span>
                  </button>
                  <button
                    onClick={handleDownloadPdf}
                    className="px-5 py-2.5 bg-[#181715] text-[#FAF9F6] rounded-full font-bold uppercase hover:bg-[#3B2F28] cursor-pointer flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5 text-[#F3E398]" />
                    <span>Muat Turun PDF</span>
                  </button>
                </div>
              </div>

              {/* Filter Bar matching Screenshot 5 */}
              <div className="bg-white border border-[#181715]/15 p-4 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono-code">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'today', label: 'Hari Ini' },
                      { id: '7d', label: '7 Hari' },
                      { id: '30d', label: '30 Hari' },
                      { id: 'month', label: 'Bulan Ini' },
                      { id: 'all', label: 'Semua Masa' },
                      { id: 'custom', label: 'Tarikh Tersuai' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setReportPeriod(p.id)}
                      className={`px-3.5 py-1.5 rounded-full uppercase font-bold cursor-pointer ${
                        reportPeriod === p.id
                          ? 'bg-[#181715] text-[#FAF9F6]'
                          : 'bg-[#FAF9F6] text-[#4A3B32] hover:bg-[#F3EFEA]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <select
                  value={reportScope}
                  onChange={(e) => setReportScope(e.target.value as ReportScope)}
                  className="px-3 py-1.5 bg-[#FAF9F6] border border-[#181715]/25 rounded-full font-bold cursor-pointer"
                >
                  <option value="validated">Skop: Hanya Transaksi Disahkan</option>
                  <option value="all">Skop: Semua Transaksi</option>
                </select>
              </div>

              {reportPeriod === 'custom' && (
                <div className="bg-white border border-[#181715]/15 p-4 flex flex-wrap gap-4 text-xs font-mono-code">
                  <div>
                    <label className="block text-[10px] uppercase mb-1">Dari Tarikh</label>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="px-3 py-1.5 border border-[#181715]/25 bg-[#FAF9F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase mb-1">Hingga Tarikh</label>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="px-3 py-1.5 border border-[#181715]/25 bg-[#FAF9F6]"
                    />
                  </div>
                </div>
              )}

              {/* Generated Insight Card matching Screenshot 5 */}
              {activeInsight && (
                <div className="bg-white border border-[#181715]/20 p-6 space-y-4 text-xs font-mono-code">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181715]/10 pb-3">
                    <div>
                      <div className="flex items-center gap-2 font-bold text-sm text-[#181715]">
                        <Sparkles className="w-4 h-4 text-[#4A3B32]" />
                        <span>Insight &amp; Strategi Jualan — {periodLabel}</span>
                      </div>
                      <span className="text-[11px] text-[#4A3B32]/75">
                        Merangkumi keadaan kedai, perkara perlu ditingkatkan, dan strategi ke hadapan (disertakan dalam PDF).
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {activeInsight.savedId ? (
                        <span className="px-3 py-1.5 bg-[#8E977E]/25 text-[#2E3B30] font-bold uppercase rounded-full flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" />
                          <span>Tersimpan di Arsip</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => void handleSaveInsightToArchive()}
                          disabled={savingInsight}
                          className="px-3.5 py-1.5 bg-[#181715] text-[#FAF9F6] font-bold uppercase rounded-full cursor-pointer hover:bg-[#3B2F28]"
                        >
                          {savingInsight ? 'Menyimpan...' : 'Simpan ke Arsip'}
                        </button>
                      )}
                      <button
                        onClick={() => setActiveInsight(null)}
                        className="px-2.5 py-1.5 text-[#4A3B32] hover:text-[#181715] cursor-pointer"
                      >
                        Tutup
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 leading-relaxed text-[#181715]">
                    <div>
                      <h4 className="font-bold uppercase text-[#4A3B32] mb-1">
                        KEADAAN KEDAI SEMASA
                      </h4>
                      <p className="whitespace-pre-line">{activeInsight.summary_text}</p>
                    </div>
                    <div>
                      <h4 className="font-bold uppercase text-[#4A3B32] mb-1">
                        PERKARA YANG PERLU DITINGKATKAN
                      </h4>
                      <p className="whitespace-pre-line">{activeInsight.improvements_text}</p>
                    </div>
                    <div>
                      <h4 className="font-bold uppercase text-[#4A3B32] mb-1">
                        CADANGAN STRATEGI JUALAN KE HADAPAN
                      </h4>
                      <p className="whitespace-pre-line">{activeInsight.recommendations_text}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Financial KPI Table (BND) matching Screenshot 6 */}
              <div className="bg-white border border-[#181715]/15 p-5 space-y-4">
                <h2 className="text-xs font-mono-code font-bold uppercase tracking-wider text-[#181715]">
                  1. Ringkasan Prestasi Kewangan &amp; Operasi
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono-code border-collapse">
                    <thead>
                      <tr className="bg-[#F3EFEA] text-[#4A3B32] text-left">
                        <th className="p-3 border border-[#181715]/10">Penunjuk Perniagaan</th>
                        <th className="p-3 border border-[#181715]/10 text-right">Nilai</th>
                        <th className="p-3 border border-[#181715]/10">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="p-3 border border-[#181715]/10 font-bold">
                          Hasil Bersih (Disahkan)
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-right font-black tabular-nums">
                          BND {reportMetrics.netRevenueBND.toFixed(2)}
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-[#4A3B32]">
                          {reportMetrics.validatedCount} transaksi disahkan
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 border border-[#181715]/10 font-bold">
                          Purata Nilai Pesanan (AOV)
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-right font-black tabular-nums">
                          BND {reportMetrics.aovBND.toFixed(2)}
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-[#4A3B32]">
                          Jumlah {reportMetrics.totalUnitsSold} unit item terjual
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 border border-[#181715]/10 font-bold">
                          Kadar Kejayaan Pembayaran
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-right font-black tabular-nums">
                          {reportMetrics.successRatePct}%
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-[#4A3B32]">
                          {reportMetrics.cancelledCount} pesanan dibatalkan
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 border border-[#181715]/10 font-bold">
                          Potensi Hasil Tertunda
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-right font-black tabular-nums">
                          BND {reportMetrics.pendingRevenueBND.toFixed(2)}
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-[#4A3B32]">
                          {reportMetrics.pendingCount} pesanan menunggu COD / pengesahan
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 border border-[#181715]/10 font-bold">
                          Jumlah Diskaun Baucar &amp; Penghantaran
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-right font-black tabular-nums">
                          BND {reportMetrics.totalDiscountBND.toFixed(2)}
                        </td>
                        <td className="p-3 border border-[#181715]/10 text-[#4A3B32]">
                          Caj penghantaran direkod: BND {reportMetrics.totalShippingBND.toFixed(2)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Category & Area Tables */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#181715]/15 p-5 space-y-3">
                  <h3 className="text-xs font-mono-code font-bold uppercase">
                    2A. Sumbangan Kategori Produk
                  </h3>
                  <table className="w-full text-xs font-mono-code border-collapse">
                    <thead>
                      <tr className="bg-[#181715] text-[#FAF9F6] text-left">
                        <th className="p-2.5">Kategori</th>
                        <th className="p-2.5 text-right">Unit</th>
                        <th className="p-2.5 text-right">Hasil (BND)</th>
                        <th className="p-2.5 text-right">%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportMetrics.categoryBreakdown.map((c) => (
                        <tr key={c.category} className="border-b border-[#181715]/10">
                          <td className="p-2.5 font-bold">{c.category}</td>
                          <td className="p-2.5 text-right tabular-nums">{c.units}</td>
                          <td className="p-2.5 text-right tabular-nums font-bold">
                            BND {c.revenueBND.toFixed(2)}
                          </td>
                          <td className="p-2.5 text-right tabular-nums">{c.sharePct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="bg-white border border-[#181715]/15 p-5 space-y-3">
                  <h3 className="text-xs font-mono-code font-bold uppercase">
                    2B. Kawasan &amp; Kaedah Penghantaran
                  </h3>
                  <table className="w-full text-xs font-mono-code border-collapse">
                    <thead>
                      <tr className="bg-[#6E4D2D] text-[#FAF9F6] text-left">
                        <th className="p-2.5">Kawasan / Serahan</th>
                        <th className="p-2.5 text-right">Pesanan</th>
                        <th className="p-2.5 text-right">Nilai (BND)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportMetrics.areaBreakdown.map((a) => (
                        <tr key={a.area} className="border-b border-[#181715]/10">
                          <td className="p-2.5 font-bold">{a.area}</td>
                          <td className="p-2.5 text-right tabular-nums">{a.orderCount}</td>
                          <td className="p-2.5 text-right tabular-nums font-bold">
                            BND {a.revenueBND.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Saved Insights Archive */}
              <div className="bg-white border border-[#181715]/15 p-5 space-y-3 text-xs font-mono-code">
                <h3 className="font-bold uppercase">
                  Arsip Insight &amp; Strategi Tersimpan ({insights.length})
                </h3>
                {insights.length === 0 ? (
                  <p className="text-[#4A3B32]/75">
                    Klik &quot;Jana Insight &amp; Strategi&quot; dan simpan untuk membina arkib laporan anda.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {insights.map((ins) => (
                      <div
                        key={ins.id}
                        className="p-3 bg-[#FAF9F6] border border-[#181715]/10 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <strong className="text-[#181715]">
                            {ins.period_label} · {ins.scope_label}
                          </strong>
                          <span className="block text-[10px] text-[#4A3B32]/70">
                            {new Date(ins.created_at).toLocaleString('ms-MY')}
                          </span>
                        </div>
                        <button
                          onClick={() =>
                            setActiveInsight({
                              summary_text: ins.summary_text,
                              improvements_text: ins.improvements_text,
                              recommendations_text: ins.recommendations_text,
                              savedId: ins.id,
                            })
                          }
                          className="px-3 py-1 bg-[#181715] text-[#FAF9F6] rounded-full text-[10px] font-bold uppercase cursor-pointer"
                        >
                          Muat ke Laporan
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. PRODUK & INVENTORI */}
          {section === 'products' && (
            <div className="space-y-6">
              {!editingProduct ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-black uppercase">Produk &amp; Inventori</h1>
                      <p className="text-xs font-mono-code text-[#4A3B32]/75">
                        Urus katalog pakaian modest, harga BND, warna, dan stok setiap saiz.
                      </p>
                    </div>
                    <button
                      onClick={startNewProduct}
                      className="px-5 py-2.5 bg-[#181715] text-[#FAF9F6] rounded-full text-xs font-mono-code font-bold uppercase cursor-pointer hover:bg-[#3B2F28] flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Produk</span>
                    </button>
                  </div>

                  <div className="bg-white border border-[#181715]/15 divide-y divide-[#181715]/10">
                    {products.map((p) => {
                      const sizesList = Object.keys(p.size_stocks || {}).join(', ');
                      const totalStock = Object.values(p.size_stocks || {}).reduce(
                        (a, b) => a + Number(b || 0),
                        0
                      );
                      const catLabel =
                        CATEGORY_OPTIONS.find((c) => c.value === p.category)?.label || p.category;
                      return (
                        <div
                          key={p.id}
                          className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs font-mono-code hover:bg-[#FAF9F6]"
                        >
                          <div className="flex items-center gap-4 min-w-[240px] flex-1">
                            <span className="text-[11px] text-[#4A3B32]/70 w-24 shrink-0">
                              {p.code}
                            </span>
                            {p.image_urls?.[0] ? (
                              <img
                                src={p.image_urls[0]}
                                alt={p.name}
                                className="w-11 h-11 object-cover border border-[#181715]/15 shrink-0"
                              />
                            ) : (
                              <div
                                className="w-11 h-11 border border-[#181715]/15 flex items-center justify-center text-[10px] font-bold shrink-0"
                                style={{ backgroundColor: p.colors?.[0]?.hex || '#F3EFEA' }}
                              >
                                {p.code.slice(-2)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <strong className="text-sm font-sans text-[#181715] block truncate">
                                {p.name}
                              </strong>
                              <span className="text-[11px] text-[#4A3B32]/75">
                                {sizesList || 'Standard'} · Jumlah stok: {totalStock}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <span className="uppercase text-[11px] text-[#4A3B32] w-28">
                              {catLabel}
                            </span>
                            <strong className="tabular-nums text-sm w-20 text-right">
                              BND {Number(p.price_bnd).toFixed(0)}
                            </strong>
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                totalStock <= 0
                                  ? 'bg-red-100 text-red-800'
                                  : totalStock <= 5
                                  ? 'bg-[#F3E398] text-[#181715]'
                                  : 'bg-[#8E977E]/25 text-[#2E3B30]'
                              }`}
                            >
                              {totalStock <= 0
                                ? 'HABIS STOK'
                                : totalStock <= 5
                                ? 'STOK RENDAH'
                                : 'STOK SEDIA'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => startEditProduct(p)}
                                className="px-3 py-1.5 border border-[#181715]/25 rounded-full text-[11px] font-bold uppercase hover:bg-[#181715] hover:text-[#FAF9F6] cursor-pointer flex items-center gap-1"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                onClick={() => void handleDeleteProduct(p.id, p.name)}
                                className="px-3 py-1.5 border border-red-200 rounded-full text-[11px] font-bold uppercase text-red-700 hover:bg-red-50 cursor-pointer flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Padam</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                /* Product Add/Edit Form matching Screenshots 1 & 2 */
                <form
                  onSubmit={handleSaveProduct}
                  className="bg-white border border-[#181715]/15 p-6 lg:p-8 space-y-6 text-xs font-mono-code"
                >
                  <div className="flex items-center justify-between border-b border-[#181715]/10 pb-4">
                    <h2 className="text-lg font-black font-sans uppercase">
                      {productForm.id ? 'Kemaskini Produk' : 'Tambah Produk Baharu'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(false)}
                      className="px-4 py-1.5 border border-[#181715]/25 rounded-full font-bold uppercase cursor-pointer hover:bg-[#F3EFEA]"
                    >
                      Kembali ke Senarai
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold uppercase mb-1">Nama Produk *</label>
                      <input
                        type="text"
                        required
                        value={productForm.name}
                        onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                        className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold uppercase mb-1">SKU *</label>
                      <input
                        type="text"
                        required
                        value={productForm.code}
                        onChange={(e) => setProductForm({ ...productForm, code: e.target.value })}
                        className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6] uppercase"
                      />
                    </div>

                    <div>
                      <label className="block font-bold uppercase mb-1">Harga (BND) *</label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        required
                        value={productForm.price_bnd}
                        onChange={(e) =>
                          setProductForm({ ...productForm, price_bnd: e.target.value })
                        }
                        className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold uppercase mb-1">Kategori *</label>
                      <select
                        value={productForm.category}
                        onChange={(e) =>
                          setProductForm({ ...productForm, category: e.target.value })
                        }
                        className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                      >
                        {CATEGORY_OPTIONS.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold uppercase mb-1">Bahan (Fabrik)</label>
                      <input
                        type="text"
                        value={productForm.fabric}
                        onChange={(e) => setProductForm({ ...productForm, fabric: e.target.value })}
                        className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold uppercase mb-1">Skala Fit</label>
                      <input
                        type="text"
                        value={productForm.fit_scale}
                        onChange={(e) =>
                          setProductForm({ ...productForm, fit_scale: e.target.value })
                        }
                        className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                      />
                    </div>
                  </div>

                  {/* Upload Foto Produk */}
                  <div className="p-4 bg-[#FAF9F6] border border-[#181715]/15 rounded-xl space-y-3">
                    <div className="text-[11px] font-bold uppercase">
                      Foto Produk (Auto-Compress WebP)
                    </div>
                    <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#181715] text-[#FAF9F6] rounded-full font-bold uppercase cursor-pointer hover:bg-[#3B2F28]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Muat Naik Foto Produk</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => void handleProductImageUpload(e.target.files)}
                      />
                    </label>
                    {productForm.imageUrls.length > 0 && (
                      <div className="flex flex-wrap gap-3 pt-2">
                        {productForm.imageUrls.map((url, idx) => (
                          <div key={idx} className="relative w-20 h-20 border border-[#181715]">
                            <img src={url} alt="" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                setProductForm((prev) => ({
                                  ...prev,
                                  imageUrls: prev.imageUrls.filter((_, i) => i !== idx),
                                }))
                              }
                              className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              ×
                            </button>
                            {idx === 0 && (
                              <span className="absolute bottom-1 left-1 bg-[#181715] text-[#FAF9F6] text-[8px] px-1">
                                UTAMA
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Warna & Hex Picker */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold uppercase mb-1">Nama Warna *</label>
                      <input
                        type="text"
                        required
                        value={productForm.colorName}
                        onChange={(e) =>
                          setProductForm({ ...productForm, colorName: e.target.value })
                        }
                        className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold uppercase mb-1">Pemilih Warna (Hex)</label>
                      <div className="flex items-center gap-2 p-1.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]">
                        <input
                          type="color"
                          value={productForm.colorHex}
                          onChange={(e) =>
                            setProductForm({ ...productForm, colorHex: e.target.value })
                          }
                          className="w-8 h-8 rounded cursor-pointer border-0"
                        />
                        <input
                          type="text"
                          value={productForm.colorHex}
                          onChange={(e) =>
                            setProductForm({ ...productForm, colorHex: e.target.value })
                          }
                          className="flex-1 bg-transparent focus:outline-none uppercase"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Ukuran & Stok Per Ukuran */}
                  <div className="p-4 bg-[#FAF9F6] border border-[#181715]/15 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-bold uppercase">Ukuran &amp; Stok Per Ukuran</div>
                        <span className="text-[11px] text-[#4A3B32]/75">
                          Tetapkan setiap saiz dan jumlah stoknya secara berasingan.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm((prev) => ({
                            ...prev,
                            sizeRows: [...prev.sizeRows, { size: 'XL', stock: 5 }],
                          }))
                        }
                        className="px-3.5 py-1.5 bg-white border border-[#181715]/25 rounded-full font-bold uppercase cursor-pointer hover:bg-[#F3EFEA]"
                      >
                        + Tambah Saiz
                      </button>
                    </div>

                    <div className="space-y-2">
                      {productForm.sizeRows.map((row, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={row.size}
                            onChange={(e) =>
                              setProductForm((prev) => ({
                                ...prev,
                                sizeRows: prev.sizeRows.map((r, i) =>
                                  i === idx ? { ...r, size: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Saiz (cth. M)"
                            className="col-span-5 p-2.5 bg-white border border-[#181715]/20 rounded-lg uppercase"
                          />
                          <input
                            type="number"
                            min="0"
                            value={row.stock}
                            onChange={(e) =>
                              setProductForm((prev) => ({
                                ...prev,
                                sizeRows: prev.sizeRows.map((r, i) =>
                                  i === idx ? { ...r, stock: Number(e.target.value) } : r
                                ),
                              }))
                            }
                            placeholder="Stok"
                            className="col-span-5 p-2.5 bg-white border border-[#181715]/20 rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setProductForm((prev) => ({
                                ...prev,
                                sizeRows: prev.sizeRows.filter((_, i) => i !== idx),
                              }))
                            }
                            className="col-span-2 p-2.5 border border-red-200 rounded-lg text-red-700 hover:bg-red-50 flex justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold uppercase mb-1">Info Model</label>
                    <input
                      type="text"
                      value={productForm.model_info}
                      onChange={(e) =>
                        setProductForm({ ...productForm, model_info: e.target.value })
                      }
                      className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-bold uppercase">Deskripsi Produk *</label>
                      <button
                        type="button"
                        onClick={handleGenerateDescription}
                        className="px-3 py-1 bg-[#FAF9F6] border border-[#181715]/25 rounded-full text-[10px] font-bold uppercase hover:bg-[#F3EFEA] cursor-pointer flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Jana Deskripsi</span>
                      </button>
                    </div>
                    <textarea
                      rows={4}
                      required
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({ ...productForm, description: e.target.value })
                      }
                      className="w-full p-3 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(false)}
                      className="px-5 py-2.5 border border-[#181715]/25 rounded-full font-bold uppercase cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="px-6 py-2.5 bg-[#181715] text-[#FAF9F6] rounded-full font-bold uppercase cursor-pointer hover:bg-[#3B2F28]"
                    >
                      {savingProduct ? 'Menyimpan...' : 'Simpan Produk'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* 5. PROMOSI & BAUCAR */}
          {section === 'promos' && (
            <div className="space-y-6 text-xs font-mono-code">
              <div>
                <h1 className="text-2xl font-black font-sans uppercase">Promosi &amp; Baucar</h1>
                <p className="text-[#4A3B32]/75 mt-1">
                  Cipta dan kawal kod baucar diskaun dalam mata wang BND atau peratus.
                </p>
              </div>

              <form
                onSubmit={handleSavePromo}
                className="bg-white border border-[#181715]/15 p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label className="block font-bold uppercase mb-1">Kod Baucar</label>
                  <input
                    type="text"
                    required
                    placeholder="cth. RAYA15"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    className="w-full p-2.5 border border-[#181715]/20 bg-[#FAF9F6] uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase mb-1">Tajuk Kempen</label>
                  <input
                    type="text"
                    placeholder="Diskaun Khas"
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    className="w-full p-2.5 border border-[#181715]/20 bg-[#FAF9F6]"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase mb-1">Jenis</label>
                  <select
                    value={promoType}
                    onChange={(e) => setPromoType(e.target.value as 'percent' | 'fixed')}
                    className="w-full p-2.5 border border-[#181715]/20 bg-[#FAF9F6]"
                  >
                    <option value="percent">Peratus (%)</option>
                    <option value="fixed">Tetap (BND)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold uppercase mb-1">Nilai</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={promoValue}
                    onChange={(e) => setPromoValue(e.target.value)}
                    className="w-full p-2.5 border border-[#181715]/20 bg-[#FAF9F6]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPromo}
                  className="py-2.5 px-4 bg-[#181715] text-[#FAF9F6] font-bold uppercase rounded-full cursor-pointer hover:bg-[#3B2F28]"
                >
                  {savingPromo ? 'Menyimpan...' : '+ Simpan Baucar'}
                </button>
              </form>

              <div className="bg-white border border-[#181715]/15 divide-y divide-[#181715]/10">
                {promos.map((p) => (
                  <div key={p.code} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <strong className="text-sm text-[#181715]">{p.code}</strong>
                      <span className="block text-[11px] text-[#4A3B32]/75">{p.title}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold">
                        {p.discount_type === 'percent'
                          ? `${p.discount_value}% OFF`
                          : `BND ${p.discount_value} OFF`}
                      </span>
                      <button
                        onClick={() => void handleTogglePromo(p)}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase cursor-pointer ${
                          p.is_active
                            ? 'bg-[#8E977E]/25 text-[#2E3B30]'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {p.is_active ? 'AKTIF' : 'NYAHAKTIF'}
                      </button>
                      <button
                        onClick={() => void handleDeletePromo(p.code)}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. PENGATURAN AKAUN (matching Screenshot 4) */}
          {section === 'account' && (
            <div className="space-y-6 text-xs font-mono-code">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] uppercase text-[#4A3B32]/70 tracking-widest">
                    PENGATURAN AKAUN ADMIN
                  </div>
                  <h1 className="text-2xl font-black font-sans uppercase mt-0.5">
                    Pengaturan Profil &amp; Akaun Admin
                  </h1>
                  <p className="text-[#4A3B32]/75">
                    Urus identiti pentadbir UmranStore untuk akaun{' '}
                    <strong>{profile?.full_name || user?.email}</strong>.
                  </p>
                </div>
                <button
                  onClick={() => setSection('dashboard')}
                  className="px-4 py-2 border border-[#181715]/25 rounded-full font-bold uppercase cursor-pointer hover:bg-[#F3EFEA]"
                >
                  ← Kembali ke Papan Utama
                </button>
              </div>

              {/* 3 Access Info Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-[#181715]/15 rounded-xl p-4 space-y-1">
                  <span className="text-[10px] uppercase text-[#4A3B32]/70">TAHAP AKSES</span>
                  <div className="text-base font-black font-sans">Pentadbir (Admin)</div>
                  <p className="text-[11px] text-[#4A3B32]/75">
                    Keizinan penuh untuk semua modul konsol UmranStore.
                  </p>
                </div>
                <div className="bg-white border border-[#181715]/15 rounded-xl p-4 space-y-1">
                  <span className="text-[10px] uppercase text-[#4A3B32]/70">KAEDAH LOG MASUK</span>
                  <div className="text-base font-black font-sans">Google OAuth &amp; Emel</div>
                  <p className="text-[11px] text-[#4A3B32]/75">
                    Menyokong log masuk Gmail serta pengesahan JWT Supabase.
                  </p>
                </div>
                <div className="bg-white border border-[#181715]/15 rounded-xl p-4 space-y-1">
                  <span className="text-[10px] uppercase text-[#4A3B32]/70">HAK OPERASI</span>
                  <div className="text-base font-black font-sans">
                    Pesanan, Katalog &amp; Laporan
                  </div>
                  <p className="text-[11px] text-[#4A3B32]/75">
                    Sahkan pesanan, urus stok BND, baucar &amp; muat turun laporan PDF.
                  </p>
                </div>
              </div>

              {/* Identity Card */}
              <div className="bg-white border border-[#181715]/15 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#181715] text-[#F3E398] flex items-center justify-center font-black text-base">
                    {(adminName || 'IJ')
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-base font-sans text-[#181715]">
                        {adminName || 'Ismail Jamil'}
                      </strong>
                      <span className="px-2.5 py-0.5 bg-[#181715] text-[#FAF9F6] rounded-full text-[9px] font-bold uppercase">
                        ADMIN UMRANSTORE
                      </span>
                    </div>
                    <div className="text-[#4A3B32]/75">{user?.email}</div>
                    <div className="text-[11px] text-[#485E4B] flex items-center gap-1 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Akses Admin Disahkan (app_metadata.role = admin)</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const res = await signInWithGoogle();
                    if (res.error) setApiError(res.error);
                  }}
                  className="px-4 py-2 border border-[#181715] rounded-full font-bold uppercase hover:bg-[#F3EFEA] cursor-pointer"
                >
                  Sambung / Tukar Akaun Google
                </button>
              </div>

              {/* Operational Profile Form */}
              <form
                onSubmit={handleSaveAccount}
                className="bg-white border border-[#181715]/15 rounded-xl p-6 space-y-4"
              >
                <div className="font-bold uppercase text-[#181715]">
                  Profil Pengurus &amp; Maklumat Operasi
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold uppercase mb-1">Nama Paparan Admin *</label>
                    <input
                      type="text"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase mb-1">No. WhatsApp Operasi</label>
                    <input
                      type="tel"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      placeholder="+673 ..."
                      className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase mb-1">Emel Akaun</label>
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full p-2.5 border border-[#181715]/15 rounded-lg bg-[#F3EFEA] text-[#4A3B32]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase mb-1">Peranan Akses Akaun</label>
                    <input
                      type="text"
                      disabled
                      value="Admin (Akses Penuh Konsol UmranStore)"
                      className="w-full p-2.5 border border-[#181715]/15 rounded-lg bg-[#F3EFEA] text-[#4A3B32]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold uppercase mb-1">
                    Alamat Gudang / Penghantaran Lalai
                  </label>
                  <textarea
                    rows={2}
                    value={adminAddress}
                    onChange={(e) => setAdminAddress(e.target.value)}
                    className="w-full p-2.5 border border-[#181715]/20 rounded-lg bg-[#FAF9F6]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingAccount}
                  className="px-6 py-2.5 bg-[#181715] text-[#FAF9F6] rounded-full font-bold uppercase cursor-pointer hover:bg-[#3B2F28]"
                >
                  {savingAccount ? 'Menyimpan...' : 'Simpan Profil Admin'}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
