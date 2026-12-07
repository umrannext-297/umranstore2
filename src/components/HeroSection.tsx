import React, { useEffect, useState } from 'react';
import { ArrowRight, Sparkles, Eye } from 'lucide-react';
import { Product, PRODUCTS, HERO_EDITORIAL_IMAGE } from '../data/products';
import { CurrencyCode, formatPrice } from '../utils/currency';
import { ProductImage } from './ProductImage';

interface HeroSectionProps {
  onExploreClick: () => void;
  onGuideClick: () => void;
  onQuickView: (product: Product, selectedColor?: { name: string; hex: string }) => void;
  featuredProduct: Product;
  currency: CurrencyCode;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreClick,
  onGuideClick,
  onQuickView,
  currency,
}) => {
  const [activeHotspot, setActiveHotspot] = useState<number>(1);
  const [imgError, setImgError] = useState(false);
  const [showCampaignPhoto, setShowCampaignPhoto] = useState(true);

  const outfitPoints = [
    {
      id: 1,
      productId: 'umr-01',
      title: '01. Butter Scallop Modest Shirt',
      malayTag: 'Kuning mentega pastel · Labuh tutup pinggul',
      priceBND: 35,
      swatch: '#F3E398',
    },
    {
      id: 2,
      productId: 'umr-03',
      title: '02. Espresso Pleated Modest Maxi Skirt',
      malayTag: 'Labuh 100cm zero-slit · Flowy tidak melekap',
      priceBND: 45,
      swatch: '#4A3B32',
    },
    {
      id: 3,
      productId: 'umr-05',
      title: '03. Longline Boxy Kurta Tee 300GSM',
      malayTag: 'Matcha sage 300GSM · Solat-ready labuh rukuk',
      priceBND: 29,
      swatch: '#8E977E',
    },
  ];

  const activePoint = outfitPoints.find((p) => p.id === activeHotspot) || outfitPoints[0];
  const matchedProduct = PRODUCTS.find((p) => p.id === activePoint.productId) || PRODUCTS[0];
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string }>(
    matchedProduct.colors[0] || { name: 'Standard', hex: activePoint.swatch }
  );

  useEffect(() => {
    setSelectedColor(matchedProduct.colors[0] || { name: 'Standard', hex: activePoint.swatch });
    setShowCampaignPhoto(activeHotspot === 1);
  }, [activeHotspot, matchedProduct, activePoint.swatch]);

  return (
    <section className="relative w-full border-b border-[#181715]/12 bg-[#FAF9F6] overflow-hidden">
      {/* Swiss Editorial Asymmetric Grid */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[620px]">
        {/* Left Column: Bold Typographic Statement & Modest Gen Z Hook */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#181715]/12 bg-[#FAF9F6]">
          <div>
            {/* Top metadata */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-code text-[#4A3B32]/80 uppercase tracking-widest mb-6">
              <span>Drop 04</span>
              <span aria-hidden="true">·</span>
              <span>Online Store & Warehouse Brunei</span>
              <span aria-hidden="true">·</span>
              <span className="font-jp">ブルネイ / 東京</span>
            </div>

            {/* Color Swatch Palette Bar */}
            <div className="flex items-center gap-2 mb-5">
              <span className="w-4 h-4 bg-[#F3E398] border border-[#181715]/15" title="Butter Cream" />
              <span className="w-4 h-4 bg-[#EBC7BE] border border-[#181715]/15" title="Dusty Blush" />
              <span className="w-4 h-4 bg-[#F4D5C6] border border-[#181715]/15" title="Soft Peach" />
              <span className="w-4 h-4 bg-[#8E977E] border border-[#181715]/15" title="Matcha Sage" />
              <span className="w-4 h-4 bg-[#4A3B32] border border-[#181715]/15" title="Espresso Brown" />
              <span className="text-[11px] font-mono-code text-[#4A3B32]/70 ml-1">
                Palet Pastel & Earth-Tone
              </span>
            </div>

            {/* Swiss Display Typography */}
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[0.98] text-[#181715] uppercase mb-6 text-balance">
              Gaya Bersih.
              <br />
              <span className="italic font-light text-[#4A3B32]">Patuh Syariat.</span>
              <br />
              Warna Gen Z.
            </h1>

            {/* Gen Z Malaysian Modest Copywriting */}
            <p className="text-base text-[#181715]/80 max-w-xl font-normal leading-relaxed mb-8">
              Tak perlu pilih antara nampak estetik atau jaga aurat. Koleksi{' '}
              <strong className="text-[#181715] font-semibold">UmranStore</strong> gabungkan struktur bersih
              Swiss-Jepun dengan rona pastel & earth-tone yang tenang—potongan longgar, kain tebal anti-jarang,
              dan labuh menutup pinggul.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 mb-10">
              <button
                onClick={onExploreClick}
                className="px-6 py-3.5 text-xs font-bold uppercase tracking-widest text-[#FAF9F6] bg-[#181715] hover:bg-[#3B2F28] transition-all flex items-center gap-3 border border-[#181715] cursor-pointer group active:scale-98"
              >
                <span>Belanja Koleksi Syar'i</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onGuideClick}
                className="px-6 py-3.5 text-xs font-bold uppercase tracking-widest text-[#181715] bg-[#F3E398] hover:bg-[#EBDA82] transition-all border border-[#181715] cursor-pointer flex items-center gap-2 active:scale-98"
              >
                <Sparkles className="w-4 h-4 text-[#181715]" />
                <span>Panduan Beli (A–D)</span>
              </button>
            </div>
          </div>

          {/* Syariat Spec Metrics */}
          <div className="pt-7 border-t border-[#181715]/12 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs font-mono-code text-[#181715]/70">
            <div>
              <span className="block text-[#181715] font-bold text-sm">ZERO-SHEER</span>
              <span className="text-[11px] text-[#4A3B32]/80">230–340 GSM Tebal</span>
            </div>
            <div>
              <span className="block text-[#181715] font-bold text-sm">ANTI-KETAT</span>
              <span className="text-[11px] text-[#4A3B32]/80">Boxy & Flowy Cut</span>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="block text-[#181715] font-bold text-sm">LABUH PENUH</span>
              <span className="text-[11px] text-[#4A3B32]/80">Tutup Pinggul & Dada</span>
            </div>
          </div>
        </div>

        {/* Right Column: Bespoke UmranStore Modest Editorial Photography + Interactive Shop-the-Look */}
        <div className="lg:col-span-6 bg-[#F3EFEA] p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative">
          <div className="flex items-center justify-between text-xs font-mono-code text-[#4A3B32] border-b border-[#181715]/12 pb-3 mb-5">
            <span className="tracking-widest uppercase font-bold">KEMPEN ASLI UMRANSTORE · DROP 04</span>
            <span className="font-jp text-[#4A3B32]/70">モデスト・スタイル</span>
          </div>

          <div className="relative flex-1 min-h-[300px] sm:min-h-[360px] aspect-[4/3] bg-[#E5DEC9] border border-[#181715]/20 overflow-hidden group">
            {showCampaignPhoto && activeHotspot === 1 ? (
              !imgError ? (
                <img
                  src={HERO_EDITORIAL_IMAGE}
                  alt="Kempen fesyen Muslim Gen Z UmranStore memaparkan padanan kemeja scallop butter yellow, skirt maxi espresso, tudung labuh, dan kurta boxy matcha sage"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F3E398]/50 via-[#FAF9F6] to-[#EBC7BE]/50">
                  <span className="font-mono-code text-xs uppercase text-[#4A3B32] font-bold">
                    UmranStore Modest Editorial
                  </span>
                  <p className="text-xs text-[#4A3B32]/70 mt-1">
                    Butter Yellow · Matcha Sage · Espresso Earth
                  </p>
                </div>
              )
            ) : (
              <ProductImage
                product={matchedProduct}
                colorHex={selectedColor.hex}
                className="transition-all duration-300"
              />
            )}

            {/* Measured Contrast Scrim */}
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#181715]/80 via-[#181715]/35 to-transparent pointer-events-none" />

            {/* Interactive Shop-The-Look Buttons */}
            <div className="absolute bottom-3 inset-x-3 flex flex-wrap items-center justify-between gap-2 z-10">
              <div className="flex flex-wrap items-center gap-2">
                {outfitPoints.map((pt) => (
                  <button
                    key={pt.id}
                    onClick={() => {
                      setActiveHotspot(pt.id);
                      if (pt.id === 1) {
                        setShowCampaignPhoto(true);
                        setSelectedColor(PRODUCTS[0].colors[0]);
                      }
                    }}
                    className={`px-2.5 py-1.5 text-[11px] font-mono-code font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeHotspot === pt.id
                        ? 'bg-[#FAF9F6] text-[#181715] border-[#FAF9F6]'
                        : 'bg-[#181715]/75 text-[#FAF9F6] border-white/25 hover:bg-[#181715]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 border border-black/20 shrink-0"
                      style={{ backgroundColor: pt.swatch }}
                    />
                    <span>0{pt.id}</span>
                  </button>
                ))}
              </div>

              {!showCampaignPhoto && activeHotspot === 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCampaignPhoto(true);
                    setSelectedColor(matchedProduct.colors[0]);
                  }}
                  className="px-2.5 py-1 text-[10px] font-mono-code font-bold uppercase bg-[#181715]/80 text-[#FAF9F6] border border-white/25 hover:bg-[#181715] cursor-pointer"
                >
                  Foto Kempen
                </button>
              )}
            </div>
          </div>

          {/* Active Selected Piece Inspector Card */}
          <div className="mt-4 bg-[#FAF9F6] border border-[#181715]/20 p-4 transition-all">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[10px] font-mono-code text-[#4A3B32]/70 uppercase tracking-wider">
                  Pakaian Padanan Dalam Kempen · {selectedColor.name}
                </div>
                <div className="text-sm font-bold text-[#181715] tracking-tight truncate">
                  {activePoint.title}
                </div>
                <div className="text-xs text-[#4A3B32]/90 truncate">{activePoint.malayTag}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-mono-code font-bold text-[#181715] tabular-nums">
                  {formatPrice(activePoint.priceBND, currency)}
                </div>
                <button
                  onClick={() => onQuickView(matchedProduct, selectedColor)}
                  className="mt-1 text-[11px] font-mono-code font-bold text-[#4A3B32] underline underline-offset-2 hover:text-[#181715] transition-colors flex items-center gap-1 cursor-pointer ml-auto"
                >
                  <Eye className="w-3 h-3" />
                  <span>Lihat Detail</span>
                </button>
              </div>
            </div>

            {/* Interactive Color Swatches in Hero Inspector */}
            <div className="mt-3 pt-2.5 border-t border-[#181715]/10 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono-code uppercase text-[#4A3B32]/70">
                Tukar Warna:
              </span>
              {matchedProduct.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    setSelectedColor(c);
                    setShowCampaignPhoto(false);
                  }}
                  className={`px-2 py-1 text-[10px] font-mono-code border flex items-center gap-1.5 cursor-pointer transition-all ${
                    selectedColor.name === c.name && (!showCampaignPhoto || activeHotspot !== 1)
                      ? 'bg-[#181715] text-[#FAF9F6] border-[#181715] font-bold'
                      : 'bg-white text-[#4A3B32] border-[#181715]/20 hover:border-[#181715]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 border border-black/20 shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Full-width 4-Column Syariat & Quality Trust Strip */}
      <div className="w-full border-t border-[#181715]/12 bg-[#F3EFEA] px-6 lg:px-12 py-5 grid grid-cols-2 md:grid-cols-4 gap-6 text-xs text-[#181715]/85 font-mono-code">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 bg-[#F3E398] text-[#181715] border border-[#181715]/20 flex items-center justify-center text-[10px] font-bold shrink-0">
            01
          </div>
          <div>
            <span className="font-bold block text-[#181715]">TIDAK JARANG</span>
            <span className="text-[11px] text-[#4A3B32]/80">Kain padat & sejuk di cuaca tropika</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-6 h-6 bg-[#EBC7BE] text-[#181715] border border-[#181715]/20 flex items-center justify-center text-[10px] font-bold shrink-0">
            02
          </div>
          <div>
            <span className="font-bold block text-[#181715]">CUTTING LONGGAR</span>
            <span className="text-[11px] text-[#4A3B32]/80">Bebas ketat & jaga aurat</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-6 h-6 bg-[#8E977E] text-[#FAF9F6] border border-[#181715]/20 flex items-center justify-center text-[10px] font-bold shrink-0">
            03
          </div>
          <div>
            <span className="font-bold block text-[#181715]">ANTI-TABARRUJ</span>
            <span className="text-[11px] text-[#4A3B32]/80">Minimalis sopan, bukan melampau</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-6 h-6 bg-[#4A3B32] text-[#FAF9F6] border border-[#181715]/20 flex items-center justify-center text-[10px] font-bold shrink-0">
            04
          </div>
          <div>
            <span className="font-bold block text-[#181715]">WAREHOUSE BRUNEI</span>
            <span className="text-[11px] text-[#4A3B32]/80">Runner / Self-Pickup & COD</span>
          </div>
        </div>
      </div>
    </section>
  );
};
