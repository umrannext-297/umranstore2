import React, { useState, useMemo } from 'react';
import { Product } from '../data/products';
import { ProductCard } from './ProductCard';
import { CurrencyCode } from '../utils/currency';
import { Search, ArrowUpDown } from 'lucide-react';

interface ProductCatalogProps {
  products: Product[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onQuickView: (product: Product, selectedColor?: { name: string; hex: string }) => void;
  onAddToCart: (product: Product, size: string, color: string) => void;
  currency: CurrencyCode;
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  selectedCategory,
  onSelectCategory,
  onQuickView,
  onAddToCart,
  currency,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'low-high' | 'high-low' | 'newest'>('featured');

  const categories = [
    { id: 'all', label: 'Semua Koleksi', jp: 'すべて' },
    { id: 'muslimah', label: 'Muslimah', jp: 'ムスリマ' },
    { id: 'muslimin', label: 'Muslimin', jp: 'ムスリム' },
    { id: 'unisex', label: 'Unisex', jp: 'ユニセックス' },
    { id: 'outerwear', label: 'Outerwear', jp: 'アウター' },
    { id: 'hijab-aksesori', label: 'Hijab & Aksesori', jp: 'ヒジャブ' },
  ];

  const filteredProducts = useMemo(() => {
    let result = products;

    if (selectedCategory !== 'all') {
      result = result.filter((p) => p.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.malayHighlight.toLowerCase().includes(q) ||
          p.syariatNotes.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q)
      );
    }

    return [...result].sort((a, b) => {
      if (sortBy === 'low-high') return a.price - b.price;
      if (sortBy === 'high-low') return b.price - a.price;
      if (sortBy === 'newest') return b.id.localeCompare(a.id);
      return b.rating - a.rating;
    });
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <section id="catalog-section" className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-16">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#181715]/12">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-code text-[#4A3B32]/70 uppercase tracking-widest mb-2">
            <span>01. Katalog Drop 04</span>
            <span aria-hidden="true">·</span>
            <span className="font-jp">厳選モデストコレクション</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-[#181715] tracking-tight uppercase text-balance">
            Koleksi Modest Berwarna Gen Z
          </h2>
          <p className="text-sm text-[#4A3B32]/80 mt-1">
            Direka mengikut prinsip syariat: kain tebal tidak jarang, potongan longgar, warna pastel & earth-tone yang tenang.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4A3B32]/50" />
          <input
            type="text"
            placeholder="Cari blouse, skirt, kurta, hijab..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-xs font-mono-code border border-[#181715]/20 focus:border-[#181715] focus:outline-none bg-[#F3EFEA]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono-code text-[#4A3B32]/60 hover:text-[#181715] cursor-pointer"
            >
              PADAM
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs & Sorting Toolbar */}
      <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#181715]/10">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#181715] text-[#FAF9F6] border-[#181715]'
                  : 'bg-[#FAF9F6] text-[#4A3B32] border-[#181715]/18 hover:border-[#181715] hover:text-[#181715]'
              }`}
            >
              <span>{cat.label}</span>
              <span className="ml-1.5 font-jp text-[10px] opacity-60">{cat.jp}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-mono-code text-[#4A3B32]/70 flex items-center gap-1">
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>Susun:</span>
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'low-high' | 'high-low' | 'newest')}
            className="text-xs font-mono-code border border-[#181715]/20 bg-[#FAF9F6] text-[#181715] px-3 py-2 focus:border-[#181715] focus:outline-none cursor-pointer"
          >
            <option value="featured">Paling Laku (Rating)</option>
            <option value="newest">Drop Terkini</option>
            <option value="low-high">Harga: Rendah ke Tinggi</option>
            <option value="high-low">Harga: Tinggi ke Rendah</option>
          </select>
        </div>
      </div>

      {/* Count line */}
      <div className="py-4 text-xs font-mono-code text-[#4A3B32]/70 flex items-center justify-between">
        <span>
          Menunjukkan <strong className="text-[#181715] font-bold">{filteredProducts.length}</strong> koleksi patuh syariat
        </span>
        <span className="font-jp text-[11px]">品格と調和</span>
      </div>

      {/* Product Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={onQuickView}
              onAddToCart={onAddToCart}
              currency={currency}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 border border-dashed border-[#181715]/20 bg-[#F3EFEA] p-8">
          <p className="text-sm font-mono-code text-[#4A3B32]/70 uppercase tracking-widest mb-2">
            TIADA PAKAIAN DIJUMPAI
          </p>
          <h3 className="text-lg font-bold text-[#181715] mb-4">
            Tiada padanan untuk carian "{searchQuery}"
          </h3>
          <p className="text-xs text-[#4A3B32]/80 max-w-sm mx-auto mb-6">
            Cuba cari kata kunci seperti "butter", "blush", "skirt", "hijab", atau "kurta".
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              onSelectCategory('all');
            }}
            className="px-5 py-2.5 bg-[#181715] text-[#FAF9F6] text-xs font-bold font-mono-code uppercase hover:bg-[#3B2F28] transition-colors cursor-pointer"
          >
            Reset Semua Filter
          </button>
        </div>
      )}
    </section>
  );
};
