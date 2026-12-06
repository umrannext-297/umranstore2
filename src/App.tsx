import React, { useEffect, useState } from 'react';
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
import { AuthProvider, useAuth } from './context/AuthContext';
import { Check, ShieldAlert, ShieldCheck, ArrowLeft } from 'lucide-react';

function UmranStoreContent() {
  const { user, isAdmin, loading } = useAuth();
  const [currency, setCurrency] = useState<CurrencyCode>('BND');
  const [cartItems, setCartItems] = useState<CartItem[]>([
    {
      id: 'init-1',
      product: PRODUCTS[0],
      size: 'M',
      color: 'Butter Cream',
      quantity: 1,
    },
  ]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AccountModalTab>('profile');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
  );

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (isAdminRoute && !loading && user && isAdmin) {
      setAuthModalTab('admin');
      setIsAuthModalOpen(true);
    }
  }, [isAdminRoute, loading, user, isAdmin]);

  const leaveAdminRoute = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    setIsAuthModalOpen(false);
  };

  const openAccountModal = (tab: AccountModalTab = 'profile') => {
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
            ) : !isAdmin ? (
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
            ) : (
              <>
                <div className="flex items-center gap-2 text-[#181715] font-black text-base uppercase">
                  <ShieldCheck className="w-5 h-5 text-[#485E4B]" />
                  <span>Panel Admin UmranStore</span>
                </div>
                <p className="text-[#4A3B32]">
                  Log masuk disahkan sebagai admin (<strong>{user.email}</strong>).
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    onClick={() => openAccountModal('admin')}
                    className="px-5 py-2.5 bg-[#181715] text-[#F3E398] font-bold uppercase cursor-pointer hover:bg-[#3B2F28]"
                  >
                    Buka Panel Admin
                  </button>
                  <button
                    onClick={leaveAdminRoute}
                    className="px-5 py-2.5 border border-[#181715] text-[#181715] font-bold uppercase cursor-pointer hover:bg-[#FAF9F6] flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Lihat Kedai</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <main className="flex-1">
        <HeroSection
          onExploreClick={() => scrollToSection('catalog-section')}
          onGuideClick={() => scrollToSection('shopping-guide-section')}
          onQuickView={(p) => setQuickViewProduct(p)}
          featuredProduct={PRODUCTS[0]}
          currency={currency}
        />

        <ShoppingGuide
          onSelectCategory={handleCategoryNav}
          onScrollToCatalog={() => scrollToSection('catalog-section')}
          onScrollToLookbook={() => scrollToSection('lookbook-section')}
          onOpenCart={() => setIsCartOpen(true)}
        />

        <ProductCatalog
          products={PRODUCTS}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onQuickView={(p) => setQuickViewProduct(p)}
          onAddToCart={handleAddToCart}
          currency={currency}
        />

        <LookbookSection
          onQuickView={(p) => setQuickViewProduct(p)}
          onAddToCart={handleAddToCart}
          currency={currency}
        />

        <PhilosophySection />

        <SocialReviews />
      </main>

      <Footer currency={currency} onCurrencyChange={setCurrency} />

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
      />

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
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
