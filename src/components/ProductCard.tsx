import React, { useState } from 'react';
import { Product } from '../data/products';
import { ProductImage } from './ProductImage';
import { CurrencyCode, formatPrice } from '../utils/currency';
import { Eye, Plus, Check } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onQuickView: (product: Product, selectedColor?: { name: string; hex: string }) => void;
  onAddToCart: (product: Product, size: string, color: string) => void;
  currency: CurrencyCode;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onQuickView,
  onAddToCart,
  currency,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || { name: 'Standard', hex: '#F3E398' });
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart(product, selectedSize, selectedColor.name);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div
      className="group relative flex flex-col bg-[#FAF9F6] border border-[#181715]/14 transition-all duration-300 hover:border-[#4A3B32] hover:shadow-md cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onQuickView(product, selectedColor)}
    >
      {/* Visual Area (65%-75% card proportion) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2EDE4] border-b border-[#181715]/10">
        <ProductImage
          product={product}
          colorHex={selectedColor.hex}
          isHovered={isHovered}
        />

        {/* Maximum 1 subtle tag */}
        {product.tag && (
          <div className="absolute top-3 left-3 bg-[#FAF9F6] text-[#181715] text-[10px] font-mono-code font-bold px-2 py-0.5 uppercase tracking-wider border border-[#181715]/25 z-20">
            {product.tag}
          </div>
        )}

        {/* Quick View Floating Button on Hover */}
        <div
          className={`absolute inset-x-3 bottom-3 z-20 transition-all duration-200 flex gap-2 ${
            isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product, selectedColor);
            }}
            className="flex-1 bg-[#FAF9F6]/95 text-[#181715] hover:bg-white text-xs font-bold font-mono-code py-2 px-3 flex items-center justify-center gap-1.5 border border-[#181715]/30 shadow-xs cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Lihat Detail</span>
          </button>
        </div>
      </div>

      {/* Card Content & Metadata */}
      <div className="p-4 flex flex-col flex-1 justify-between bg-[#FAF9F6]">
        <div>
          {/* Unboxed Metadata Line */}
          <div className="flex items-center justify-between text-xs text-[#4A3B32]/70 font-mono-code mb-1">
            <span className="uppercase">{product.category.replace('-', ' & ')}</span>
            <span className="font-jp text-[11px] truncate max-w-[120px]">{product.jpName}</span>
          </div>

          {/* Product Name */}
          <h3 className="text-base font-bold text-[#181715] tracking-tight leading-snug group-hover:underline underline-offset-2">
            {product.name}
          </h3>

          {/* Modest highlight */}
          <p className="mt-1.5 text-xs text-[#4A3B32]/85 line-clamp-2 leading-relaxed">
            {product.malayHighlight}
          </p>
        </div>

        {/* Price, Swatches & Quick Add Module */}
        <div className="mt-4 pt-3 border-t border-[#181715]/10 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold font-mono-code text-[#181715] tabular-nums">
                {formatPrice(product.price, currency)}
              </span>
              {product.originalPrice && (
                <span className="text-xs font-mono-code text-[#4A3B32]/45 line-through tabular-nums">
                  {formatPrice(product.originalPrice, currency)}
                </span>
              )}
            </div>

            {/* Interactive Color Swatches */}
            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              <span className="text-[10px] font-mono-code text-[#4A3B32]/70 hidden xl:inline mr-0.5 truncate max-w-[78px]">
                {selectedColor.name}
              </span>
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  onClick={() => setSelectedColor(c)}
                  title={c.name}
                  aria-label={`Pilih warna ${c.name}`}
                  className={`w-4 h-4 border transition-transform cursor-pointer ${
                    selectedColor.name === c.name
                      ? 'border-[#181715] ring-1 ring-[#181715] scale-110'
                      : 'border-[#181715]/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Size Selector Strip */}
          <div
            className="flex items-center gap-1.5 pt-0.5 overflow-x-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            {product.sizes.map((size) => (
              <button
                key={size}
                onClick={() => setSelectedSize(size)}
                className={`text-[10px] font-mono-code py-1 px-2 border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedSize === size
                    ? 'bg-[#181715] text-[#FAF9F6] border-[#181715] font-bold'
                    : 'bg-white text-[#4A3B32] border-[#181715]/20 hover:border-[#181715]'
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          {/* Direct Add to Cart Action */}
          <button
            onClick={handleAdd}
            className={`w-full mt-1 py-2.5 px-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 border transition-all cursor-pointer ${
              justAdded
                ? 'bg-[#5F7161] text-[#FAF9F6] border-[#5F7161]'
                : 'bg-[#181715] text-[#FAF9F6] border-[#181715] hover:bg-[#3B2F28]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Dimasukkan ({selectedSize})</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Ke Beg</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
