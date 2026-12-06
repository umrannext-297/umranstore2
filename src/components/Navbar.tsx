import React from 'react';
import { ShoppingBag, User, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AccountModalTab } from './AuthAccountModal';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenAccount: (tab?: AccountModalTab) => void;
  onSelectCategory: (category: string) => void;
  onScrollToGuide: () => void;
  onScrollToLookbook: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  onOpenCart,
  onOpenAccount,
  onSelectCategory,
  onScrollToGuide,
  onScrollToLookbook,
}) => {
  const { user, profile, isAdmin } = useAuth();
  const displayName = profile?.full_name?.trim()
    ? profile.full_name.trim().split(' ')[0]
    : user?.email?.split('@')[0];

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

      {/* Zone 3: Account, Admin (if admin), and Cart actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        {isAdmin && (
          <button
            onClick={() => onOpenAccount('admin')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#181715] bg-[#F3E398] hover:bg-[#EBDA82] transition-all cursor-pointer whitespace-nowrap shrink-0 border border-[#181715]"
            aria-label="Panel Admin"
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden sm:inline">Admin</span>
          </button>
        )}

        <button
          onClick={() => onOpenAccount('profile')}
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#181715] bg-[#FAF9F6] hover:bg-[#F3EFEA] transition-all cursor-pointer whitespace-nowrap shrink-0 border border-[#181715]"
          aria-label={user ? 'Akaun Saya' : 'Log Masuk / Daftar'}
        >
          <User className="w-4 h-4" />
          <span className="hidden sm:inline">{user ? displayName || 'Profil' : 'Log Masuk'}</span>
        </button>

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
