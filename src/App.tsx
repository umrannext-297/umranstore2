import React, { useCallback, useEffect, useState } from 'react';
import { PRODUCTS, Product } from './data/products';
import { CurrencyCode } from './utils/currency';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ShoppingGuide } from './components/ShoppingGuide';
import { ProductCatalog } from './components/ProductCatalog';
import { LookbookSection } from './components/LookbookSection';
import { PhilosophySection } from './components/PhilosophySection';
import { SocialReviews } from './components/SocialReviews';
import { Footer } from './components/Footer';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { AuthAccountModal, type AccountModalTab } from './components/AuthAccountModal';
import { AdminConsole } from './components/AdminConsole';
import { AuthProvider, useAuth } from './context/AuthContext';
import { supabase, type DbProductRecord } from './lib/supabase';
import { Check, ShieldAlert, ArrowLeft } from 'lucide-react';

function mapDbProductToProduct(row: DbProductRecord): Product {
  const staticMatch = PRODUCTS.find((p) => p.id === row.id || p.code === row.code);
  const sizeEntries = Object.entries(row.size_stocks || {});
  const totalStock = sizeEntries.reduce((acc, [, qty]) => acc + Number(qty || 0), 0);
  const sizes = sizeEntries.length > 0 ? sizeEntries.map(([sz]) => sz) : ['S', 'M', 'L'];

  return {
    id: row.id,
    code: row.code,
    name: row.name,
    jpName: row.jp_name || staticMatch?.jpName || 'ウムラン・コレクション',
    category: (row.category as Product['category']) || 'muslimah',
    price: Number(row.price_bnd),
    originalPrice: row.original_price_bnd ? Number(row.original_price_bnd) : staticMatch?.originalPrice,
    tag: row.tag || staticMatch?.tag,
    gsm: row.gsm ?? staticMatch?.gsm ?? 240,
    rating: staticMatch?.rating ?? 4.9,
    reviewsCount: staticMatch?.reviewsCount ?? 42,
    description: row.description || staticMatch?.description || '',
    malayHighlight: row.malay_highlight || staticMatch?.malayHighlight || row.description || '',
    syariatNotes:
      row.syariat_notes || staticMatch?.syariatNotes || 'Potongan longgar · Kain tebal zero-sheer',
    fitAdvice: row.fit_advice || staticMatch?.fitAdvice || 'Potongan relaxed modest.',
    modelInfo: row.model_info || staticMatch?.modelInfo || '',
    colors:
      Array.isArray(row.colors) && row.colors.length > 0
        ? row.colors
        : [{ name: 'Earth Brown', hex: '#4A3B32' }],
    sizes,
    inStock: row.in_stock && totalStock > 0,
    stockCount: totalStock || staticMatch?.stockCount || 10,
    image: row.image_urls?.[0] || staticMatch?.image || PRODUCTS[0].image,
    graphicType:
      (row.graphic_type as Product['graphicType']) || staticMatch?.graphicType || 'blouse',
  };
}

function UmranStoreContent() {
  const { user, isAdmin, loading } = useAuth();
  const [currency, setCurrency] = useState<CurrencyCode>('BND');
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AccountModalTab>('profile');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [quickViewColor, setQuickViewColor] = useState<{ name: string; hex: string } | null>(null);

  const openQuickView = (product: Product, color?: { name: string; hex: string }) => {
    setQuickViewColor(color || product.colors[0] || null);
    setQuickViewProduct(product);
  };
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
  );
  const [legalRoute, setLegalRoute] = useState<'privacy' | 'terms' | null>(() => {
    if (typeof window === 'undefined') return null;
    if (window.location.pathname === '/privacy') return 'privacy';
    if (window.location.pathname === '/terms') return 'terms';
    return null;
  });

  const loadCatalogFromSupabase = useCallback(async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data && data.length > 0) {
      const mapped = (data as DbProductRecord[]).map(mapDbProductToProduct);
      setProducts(mapped);
    }
  }, []);

  useEffect(() => {
    void loadCatalogFromSupabase();
  }, [loadCatalogFromSupabase]);

  // Ensure cart resets to empty when user logs out (and starts empty for guests/new signups)
  const prevUserIdRef = React.useRef<string | null>(null);
  useEffect(() => {
    const currentId = user?.id ?? null;
    if (prevUserIdRef.current && !currentId) {
      setCartItems([]);
    }
    prevUserIdRef.current = currentId;
  }, [user]);

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;
      setIsAdminRoute(path.startsWith('/admin'));
      setLegalRoute(path === '/privacy' ? 'privacy' : path === '/terms' ? 'terms' : null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openLegalRoute = (page: 'privacy' | 'terms') => {
    window.history.pushState({}, '', `/${page}`);
    setIsAdminRoute(false);
    setLegalRoute(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const leaveLegalRoute = () => {
    window.history.pushState({}, '', '/');
    setLegalRoute(null);
  };

  const openAdminRoute = () => {
    window.history.pushState({}, '', '/admin');
    setIsAdminRoute(true);
    setIsAuthModalOpen(false);
  };

  const leaveAdminRoute = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    setIsAuthModalOpen(false);
  };

  const openAccountModal = (tab: AccountModalTab = 'profile') => {
    if (tab === 'admin' && isAdmin) {
      openAdminRoute();
      return;
    }
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAddToCart = (product: Product, size: string, color: string) => {
    setCartItems((prev) => {
      const existing = prev.find(
        (item) => item.product.id === product.id && item.size === size && item.color === color
      );
      if (existing) {
        return prev.map((item) =>
          item.id === existing.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: `${product.id}-${size}-${color}-${Date.now()}`,
          product,
          size,
          color,
          quantity: 1,
        },
      ];
    });
    showToast(`${product.name} (${size}) ditambah ke beg belanja.`);
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCategoryNav = (cat: string) => {
    setSelectedCategory(cat);
    scrollToSection('catalog-section');
  };

  // Full-page Admin Console when on /admin and authenticated as admin
  if (isAdminRoute && !loading && user && isAdmin) {
    return (
      <>
        <AdminConsole
          onBackToStore={leaveAdminRoute}
          onCatalogUpdated={() => void loadCatalogFromSupabase()}
          onShowToast={showToast}
        />
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#261F1B] text-[#FAF9F6] px-4 py-3 text-xs font-mono-code border border-[#F3E398]/30 shadow-2xl flex items-center gap-3">
            <Check className="w-4 h-4 text-[#F3E398]" />
            <span>{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] text-[#181715] flex flex-col font-sans selection:bg-[#4A3B32] selection:text-[#FAF9F6]">
      <AnnouncementBar />

      <Navbar
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAccount={openAccountModal}
        onSelectCategory={handleCategoryNav}
        onScrollToGuide={() => scrollToSection('shopping-guide-section')}
        onScrollToLookbook={() => scrollToSection('lookbook-section')}
      />

      {legalRoute && (
        <section className="max-w-3xl w-full mx-auto my-12 px-6">
          <div className="bg-white border border-[#181715] p-6 sm:p-8 space-y-4 font-mono-code text-xs shadow-lg">
            <div className="flex items-center justify-between border-b border-[#181715]/15 pb-3">
              <h1 className="text-lg font-black font-sans uppercase text-[#181715]">
                {legalRoute === 'privacy' ? 'Dasar Privasi UmranStore' : 'Terma & Syarat UmranStore'}
              </h1>
              <button
                onClick={leaveLegalRoute}
                className="px-4 py-1.5 border border-[#181715] font-bold uppercase cursor-pointer hover:bg-[#F3EFEA] flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Kedai</span>
              </button>
            </div>
            {legalRoute === 'privacy' ? (
              <div className="space-y-3 text-[#4A3B32] leading-relaxed">
                <p>
                  <strong>UmranStore</strong> menghormati privasi anda. Kami hanya mengumpulkan maklumat asas akaun (nama, alamat emel Gmail/emel berdaftar, nombor WhatsApp, dan alamat penghantaran) untuk memproses pesanan dan menyimpan profil pelanggan anda dengan selamat melalui Supabase.
                </p>
                <p>
                  Data anda tidak dijual atau dikongsikan kepada pihak ketiga selain penyedia infrastruktur autentikasi &amp; pangkalan data (Supabase) serta pengurusan penghantaran pesanan anda. Untuk pertanyaan privasi atau pemadaman akaun, hubungi <strong>umrannext@gmail.com</strong>.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-[#4A3B32] leading-relaxed">
                <p>
                  Dengan menggunakan platform <strong>UmranStore</strong>, pengguna bersetuju untuk memberikan maklumat penghantaran yang tepat semasa checkout serta mematuhi polisi tukar saiz dalam tempoh 7 hari dari tarikh penerimaan.
                </p>
                <p>
                  Semua harga dipaparkan dalam Dolar Brunei (BND) sebagai mata wang utama bersama anggaran penukaran IDR dan MYR. Pembayaran kad kredit dan Wise Business di platform ini beroperasi dalam mod prototaip.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {isAdminRoute && (
        <section className="max-w-3xl w-full mx-auto my-12 px-6">
          <div className="bg-[#F3EFEA] border border-[#181715] p-6 sm:p-8 space-y-4 font-mono-code text-xs shadow-lg">
            {loading ? (
              <div className="text-[#4A3B32] uppercase font-bold">Mengesahkan akses admin...</div>
            ) : !user ? (
              <>
                <div className="flex items-center gap-2 text-[#181715] font-black text-base uppercase">
                  <ShieldAlert className="w-5 h-5 text-[#4A3B32]" />
                  <span>401 · Akses /admin Terhad</span>
                </div>
                <p className="text-[#4A3B32] leading-relaxed">
                  Halaman ini khusus untuk pentadbir UmranStore. Sila log masuk dengan akaun admin yang sah.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    onClick={() => openAccountModal('profile')}
                    className="px-5 py-2.5 bg-[#181715] text-[#FAF9F6] font-bold uppercase cursor-pointer hover:bg-[#3B2F28]"
                  >
                    Log Masuk Admin
                  </button>
                  <button
                    onClick={leaveAdminRoute}
                    className="px-5 py-2.5 border border-[#181715] text-[#181715] font-bold uppercase cursor-pointer hover:bg-[#FAF9F6] flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali ke Kedai</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-red-800 font-black text-base uppercase">
                  <ShieldAlert className="w-5 h-5" />
                  <span>403 · Akses Ditolak (Bukan Admin)</span>
                </div>
                <p className="text-[#4A3B32] leading-relaxed">
                  Akaun <strong>{user.email}</strong> tidak mempunyai peranan admin untuk mengakses halaman <code>/admin</code>.
                </p>
                <button
                  onClick={leaveAdminRoute}
                  className="px-5 py-2.5 bg-[#181715] text-[#FAF9F6] font-bold uppercase cursor-pointer hover:bg-[#3B2F28] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Kedai</span>
                </button>
              </>
            )}
          </div>
        </section>
      )}

      <main className="flex-1">
        <HeroSection
          onExploreClick={() => scrollToSection('catalog-section')}
          onGuideClick={() => scrollToSection('shopping-guide-section')}
          onQuickView={openQuickView}
          featuredProduct={products[0] || PRODUCTS[0]}
          currency={currency}
        />

        <ShoppingGuide
          onSelectCategory={handleCategoryNav}
          onScrollToCatalog={() => scrollToSection('catalog-section')}
          onScrollToLookbook={() => scrollToSection('lookbook-section')}
          onOpenCart={() => setIsCartOpen(true)}
        />

        <ProductCatalog
          products={products}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onQuickView={openQuickView}
          onAddToCart={handleAddToCart}
          currency={currency}
        />

        <LookbookSection
          onQuickView={openQuickView}
          onAddToCart={handleAddToCart}
          currency={currency}
        />

        <PhilosophySection />

        <SocialReviews />
      </main>

      <Footer
        currency={currency}
        onCurrencyChange={setCurrency}
        onOpenLegal={openLegalRoute}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onOpenAuth={() => {
          setIsCartOpen(false);
          openAccountModal('profile');
        }}
        currency={currency}
      />

      <AuthAccountModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialTab={authModalTab}
        currency={currency}
        onShowToast={showToast}
        onOpenAdminConsole={openAdminRoute}
      />

      <QuickViewModal
        product={quickViewProduct}
        initialColor={quickViewColor}
        onClose={() => {
          setQuickViewProduct(null);
          setQuickViewColor(null);
        }}
        onAddToCart={handleAddToCart}
        currency={currency}
      />

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#261F1B] text-[#FAF9F6] px-4 py-3 text-xs font-mono-code border border-[#F3E398]/30 shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Check className="w-4 h-4 text-[#F3E398]" />
          <span>{toastMessage}</span>
          <button
            onClick={() => setIsCartOpen(true)}
            className="ml-2 underline font-bold uppercase text-[#F3E398] hover:text-white cursor-pointer"
          >
            Buka Beg
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <UmranStoreContent />
    </AuthProvider>
  );
}
