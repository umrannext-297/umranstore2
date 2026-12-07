import React, { useState, useEffect } from 'react';
import { Product } from '../data/products';
import { ProductImage } from './ProductImage';
import { CurrencyCode, formatPrice } from '../utils/currency';
import { X, Check, ShieldCheck, Truck, RefreshCw, Plus, Star } from 'lucide-react';

interface QuickViewModalProps {
  product: Product | null;
  initialColor?: { name: string; hex: string } | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, color: string) => void;
  currency: CurrencyCode;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  initialColor,
  onClose,
  onAddToCart,
  currency,
}) => {
  const [selectedSize, setSelectedSize] = useState('M');
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string }>({
    name: 'Standard',
    hex: '#F3E398',
  });
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[0] || 'M');
      setSelectedColor(initialColor || product.colors[0] || { name: 'Standard', hex: '#F3E398' });
      setAdded(false);
    }
  }, [product, initialColor]);

  if (!product) return null;

  const handleAdd = () => {
    onAddToCart(product, selectedSize, selectedColor.name);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      onClose();
    }, 1100);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#181715]/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#FAF9F6] border border-[#181715] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-8 h-8 bg-[#181715] text-[#FAF9F6] flex items-center justify-center hover:bg-[#3B2F28] transition-colors cursor-pointer border border-[#181715]"
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Column: Garment Graphic & Visual Specs */}
        <div className="w-full md:w-1/2 bg-[#F2EDE4] p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#181715]/15 min-h-[300px]">
          <div className="flex items-center justify-between text-xs font-mono-code text-[#4A3B32]/70 border-b border-[#181715]/12 pb-3">
            <span>SPEC · {product.code}</span>
            <span className="font-jp text-[11px]">{product.jpName}</span>
          </div>

          <div className="my-auto py-4">
            <div className="aspect-[4/3] w-full border border-[#181715]/12 overflow-hidden">
              <ProductImage
                product={product}
                colorHex={selectedColor.hex}
                isHovered={true}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#181715]/12 flex items-center justify-between text-xs font-mono-code text-[#4A3B32]">
            <span>{product.gsm ? `${product.gsm} GSM ANTI-JARANG` : 'FABRIK PREMIUM'}</span>
            <span className="text-[#5F7161] font-bold">STOK: {product.stockCount} HELAI</span>
          </div>
        </div>

        {/* Right Column: Detailed Purchasing & Syariat Sizing Module */}
        <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex items-center justify-between text-xs font-mono-code text-[#4A3B32]/70 uppercase tracking-widest mb-1 pr-8">
              <span>{product.category.replace('-', ' & ')}</span>
              <div className="flex items-center gap-1 text-[#181715]">
                <Star className="w-3 h-3 fill-[#4A3B32] text-[#4A3B32]" />
                <span className="font-bold tabular-nums">{product.rating}</span>
                <span className="text-[#4A3B32]/50 tabular-nums">({product.reviewsCount})</span>
              </div>
            </div>

            <h2 className="text-2xl font-black text-[#181715] tracking-tight uppercase leading-snug">
              {product.name}
            </h2>

            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-2xl font-bold font-mono-code text-[#181715] tabular-nums">
                {formatPrice(product.price, currency)}
              </span>
              {product.originalPrice && (
                <span className="text-sm font-mono-code text-[#4A3B32]/45 line-through tabular-nums">
                  {formatPrice(product.originalPrice, currency)}
                </span>
              )}
            </div>

            {/* Syariat Specification Box */}
            <div className="mt-4 p-3 bg-[#F3E398]/35 border border-[#181715]/15">
              <div className="text-[10px] font-mono-code font-bold text-[#4A3B32] uppercase tracking-wider mb-0.5">
                SEMAKAN PATUH SYARIAT:
              </div>
              <p className="text-xs font-medium text-[#181715] leading-relaxed">
                {product.syariatNotes}
              </p>
            </div>

            {/* Description */}
            <p className="mt-4 text-xs text-[#4A3B32]/90 leading-relaxed">{product.description}</p>

            {/* Color Selection */}
            {product.colors.length > 0 && (
              <div className="mt-5">
                <div className="text-xs font-mono-code text-[#4A3B32]/75 uppercase tracking-wider mb-2">
                  WARNA: <span className="font-bold text-[#181715]">{selectedColor.name}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color.name}
                      onClick={() => setSelectedColor(color)}
                      className={`px-3 py-1.5 text-xs font-mono-code border transition-all cursor-pointer flex items-center gap-2 ${
                        selectedColor.name === color.name
                          ? 'border-[#181715] bg-[#181715] text-[#FAF9F6] font-bold'
                          : 'border-[#181715]/20 bg-white text-[#4A3B32] hover:border-[#181715]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 border border-black/20 shrink-0"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span>{color.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selection */}
            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-code text-[#4A3B32]/75 uppercase tracking-wider mb-2">
                <span>PILIH SAIZ:</span>
                <span className="text-[11px] text-[#4A3B32]">{product.modelInfo}</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`py-2 px-1 text-xs font-mono-code border transition-all cursor-pointer truncate ${
                      selectedSize === size
                        ? 'bg-[#181715] text-[#FAF9F6] border-[#181715] font-bold'
                        : 'bg-white text-[#4A3B32] border-[#181715]/20 hover:border-[#181715]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              <div className="mt-2 text-[11px] text-[#4A3B32]/70 font-mono-code">
                Tips saiz: {product.fitAdvice}
              </div>
            </div>
          </div>

          {/* Action Module */}
          <div className="mt-7 pt-5 border-t border-[#181715]/12">
            <button
              onClick={handleAdd}
              className={`w-full py-3.5 px-4 text-xs font-bold uppercase tracking-widest font-mono-code flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                added
                  ? 'bg-[#5F7161] border-[#5F7161] text-[#FAF9F6]'
                  : 'bg-[#181715] text-[#FAF9F6] border-[#181715] hover:bg-[#3B2F28]'
              }`}
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Dimasukkan ({selectedSize})</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Tambah Ke Beg — {formatPrice(product.price, currency)}</span>
                </>
              )}
            </button>

            <div className="mt-4 grid grid-cols-3 gap-2 text-[10px] font-mono-code text-[#4A3B32]/70 text-center">
              <div className="flex flex-col items-center gap-1">
                <Truck className="w-3.5 h-3.5" />
                <span>Pos 24 Jam</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Tukar Saiz 7 Hari</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Patuh Syariat</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
