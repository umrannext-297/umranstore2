import React from 'react';
import { ShoppingBag } from 'lucide-react';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  onSelectCategory: (category: string) => void;
  onScrollToGuide: () => void;
  onScrollToLookbook: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  onOpenCart,
  onSelectCategory,
  onScrollToGuide,
  onScrollToLookbook,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#181715]/10 px-6 lg:px-12 py-4 flex items-center justify-between gap-8 transition-all">
      {/* Zone 1: Single-element Brand Wordmark */}
      <a
        href="#"
        className="text-xl md:text-2xl font-black tracking-tighter text-[#181715] uppercase whitespace-nowrap shrink-0"
      >
        UMRANSTORE
      </a>

      {/* Zone 2: 5 concise single-line navigation links */}
      <nav className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-wider text-[#181715]/70">
        <button
          onClick={() => onSelectCategory('all')}
          className="hover:text-[#181715] transition-colors whitespace-nowrap shrink-0 hover:underline decoration-1 underline-offset-4 cursor-pointer"
        >
          Koleksi Drop
        </button>
        <button
          onClick={() => onSelectCategory('muslimah')}
          className="hover:text-[#181715] transition-colors whitespace-nowrap shrink-0 hover:underline decoration-1 underline-offset-4 cursor-pointer"
        >
          Muslimah
        </button>
        <button
          onClick={() => onSelectCategory('muslimin')}
          className="hover:text-[#181715] transition-colors whitespace-nowrap shrink-0 hover:underline decoration-1 underline-offset-4 cursor-pointer"
        >
          Muslimin
        </button>
        <button
          onClick={onScrollToGuide}
          className="hover:text-[#181715] transition-colors whitespace-nowrap shrink-0 hover:underline decoration-1 underline-offset-4 cursor-pointer"
        >
          Cara Beli
        </button>
        <button
          onClick={onScrollToLookbook}
          className="hover:text-[#181715] transition-colors whitespace-nowrap shrink-0 hover:underline decoration-1 underline-offset-4 cursor-pointer"
        >
          Fit Check
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onOpenCart}
          className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#FAF9F6] bg-[#181715] hover:bg-[#3B2F28] transition-all cursor-pointer whitespace-nowrap shrink-0 border border-[#181715] active:scale-95"
          aria-label="Buka Beg Belanja"
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="hidden sm:inline">Beg Belanja</span>
          <span className="bg-[#F3E398] text-[#181715] text-[11px] font-mono-code font-bold px-1.5 py-0.2">
            {cartCount}
          </span>
        </button>
      </div>
    </header>
  );
};
