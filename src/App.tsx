import React, { useState } from 'react';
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
import { AuthProvider } from './context/AuthContext';
import { Check } from 'lucide-react';

function UmranStoreContent() {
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
    <div className="min-h-screen bg-[#FAF9F6] text-[#181715] flex flex-col font-sans selection:bg-[#4A3B32] selection:text-[#FAF9F6]">
      <AnnouncementBar />

      <Navbar
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAccount={openAccountModal}
        onSelectCategory={handleCategoryNav}
        onScrollToGuide={() => scrollToSection('shopping-guide-section')}
        onScrollToLookbook={() => scrollToSection('lookbook-section')}
      />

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
