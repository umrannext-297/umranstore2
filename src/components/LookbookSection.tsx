import React, { useState } from 'react';
import { LOOKBOOK_SETS, PRODUCTS, Product } from '../data/products';
import { ProductImage } from './ProductImage';
import { CurrencyCode, formatPrice } from '../utils/currency';
import { Eye } from 'lucide-react';

interface LookbookSectionProps {
  onQuickView: (product: Product, selectedColor?: { name: string; hex: string }) => void;
  onAddToCart: (product: Product, size: string, color: string) => void;
  currency: CurrencyCode;
}

export const LookbookSection: React.FC<LookbookSectionProps> = ({ onQuickView, currency }) => {
  const [activeLookIndex, setActiveLookIndex] = useState(0);
  const currentLook = LOOKBOOK_SETS[activeLookIndex];

  const lookProducts = currentLook.primaryItems
    .map((id) => PRODUCTS.find((p) => p.id === id))
    .filter(Boolean) as Product[];

  return (
    <section id="lookbook-section" className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-20">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#181715]/12">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-code text-[#4A3B32]/70 uppercase tracking-widest mb-2">
            <span>02. Editorial Lookbook</span>
            <span aria-hidden="true">·</span>
            <span className="font-jp">ルックブック</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-[#181715] tracking-tight uppercase text-balance">
            Fit Check Modest & Bersih
          </h2>
          <p className="text-sm text-[#4A3B32]/85 mt-1 max-w-xl">
            Menyatukan etika berpakaian Muslim dengan estetika Gen Z: warna lembut, siluet terstruktur, dan bebas daripada gaya ketat atau melampau.
          </p>
        </div>

        {/* Lookbook Switcher Tabs */}
        <div className="flex items-center gap-2">
          {LOOKBOOK_SETS.map((look, idx) => (
            <button
              key={look.id}
              onClick={() => setActiveLookIndex(idx)}
              className={`px-4 py-2 text-xs font-mono-code font-bold uppercase tracking-wider border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeLookIndex === idx
                  ? 'bg-[#181715] text-[#FAF9F6] border-[#181715]'
                  : 'bg-[#FAF9F6] text-[#4A3B32] border-[#181715]/20 hover:border-[#181715]'
              }`}
            >
              LOOK 0{idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Editorial Look Display */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Editorial Spread Canvas */}
        <div className="lg:col-span-7 bg-[#F3EFEA] text-[#181715] p-8 lg:p-10 flex flex-col justify-between border border-[#181715]/15 min-h-[480px] relative">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-mono-code text-[#4A3B32] uppercase tracking-widest mb-2">
                KURASI EDITORIAL · {currentLook.jpSubtitle}
              </div>
              <h3 className="text-2xl md:text-3xl font-black tracking-tight text-[#181715] uppercase mb-3">
                {currentLook.title}
              </h3>
              <p className="text-sm text-[#4A3B32]/90 max-w-lg leading-relaxed">
                {currentLook.description}
              </p>
            </div>
          </div>

          {/* Lookbook Garment Composite Preview */}
          <div className="my-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {lookProducts.map((prod) => (
              <div
                key={prod.id}
                onClick={() => onQuickView(prod)}
                className="group/item bg-[#FAF9F6] border border-[#181715]/15 p-2.5 flex flex-col justify-between cursor-pointer hover:border-[#181715] transition-all"
              >
                <div className="text-[9px] font-mono-code text-[#4A3B32]/60 truncate mb-1.5">
                  {prod.code}
                </div>
                <div className="aspect-[4/3] overflow-hidden border border-[#181715]/10">
                  <ProductImage product={prod} />
                </div>
                <div className="pt-2.5 mt-2 border-t border-[#181715]/10">
                  <div className="text-xs font-bold text-[#181715] truncate">{prod.name}</div>
                  <div className="text-[11px] font-mono-code text-[#4A3B32] font-bold tabular-nums">
                    {formatPrice(prod.price, currency)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Unboxed Metadata Tags */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#181715]/12 text-xs font-mono-code text-[#4A3B32]">
            {currentLook.tags.map((tag, i) => (
              <React.Fragment key={tag}>
                <span>{tag}</span>
                {i < currentLook.tags.length - 1 && <span aria-hidden="true">·</span>}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Right Column: Garment List Breakdown */}
        <div className="lg:col-span-5 flex flex-col justify-between border border-[#181715]/15 bg-[#FAF9F6] p-6 lg:p-8">
          <div>
            <div className="text-xs font-mono-code text-[#4A3B32]/70 uppercase tracking-wider mb-4 pb-2 border-b border-[#181715]/12">
              PAKAIAN DALAM SET INI ({lookProducts.length} ITEM)
            </div>

            <div className="space-y-3.5">
              {lookProducts.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onQuickView(item)}
                  className="bg-[#F3EFEA]/60 border border-[#181715]/12 p-3.5 flex items-center justify-between gap-4 hover:border-[#181715] transition-all cursor-pointer"
                >
                  <div className="w-20 aspect-[4/3] border border-[#181715]/10 shrink-0 overflow-hidden">
                    <ProductImage product={item} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-mono-code text-[#4A3B32]/60 uppercase truncate">
                      {item.code}
                    </div>
                    <div className="text-sm font-bold text-[#181715] truncate">{item.name}</div>
                    <div className="text-xs font-mono-code font-bold text-[#4A3B32] mt-0.5 tabular-nums">
                      {formatPrice(item.price, currency)}
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickView(item);
                    }}
                    className="p-2 border border-[#181715]/20 hover:border-[#181715] hover:bg-[#181715] hover:text-[#FAF9F6] transition-colors cursor-pointer text-xs shrink-0"
                    title="Lihat Detail"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Styling & Syariat Advice */}
          <div className="mt-8 bg-[#F3E398]/35 p-4 border border-[#181715]/15">
            <span className="text-[10px] font-mono-code text-[#4A3B32] uppercase font-bold block mb-1">
              NOTA GAYA PATUH SYARIAT:
            </span>
            <p className="text-xs text-[#181715]/85 leading-relaxed">
              "Trend Gen Z tak semestinya perlu pakai pakaian singkat atau ketat. Pilih rona pastel lembut dengan potongan labuh dan longgar—kelihatan moden, bersih, serta tetap menjaga kehormatan diri."
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
