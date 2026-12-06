import React from 'react';
import { ArrowRight, ShoppingBag, PlusCircle, SlidersHorizontal, CheckSquare } from 'lucide-react';

interface ShoppingGuideProps {
  onSelectCategory: (category: string) => void;
  onScrollToCatalog: () => void;
  onScrollToLookbook: () => void;
  onOpenCart: () => void;
}

export const ShoppingGuide: React.FC<ShoppingGuideProps> = ({
  onSelectCategory,
  onScrollToCatalog,
  onScrollToLookbook,
  onOpenCart,
}) => {
  const steps = [
    {
      letter: 'A',
      jpLabel: 'カテゴリー選択',
      title: 'Pilih Kategori Anda',
      desc: 'Mulakan dengan memilih koleksi Muslimah, Muslimin, Unisex, Outerwear, atau Hijab & Aksesori mengikut keperluan harian anda.',
      accent: 'bg-[#F3E398] text-[#181715]',
      icon: SlidersHorizontal,
    },
    {
      letter: 'B',
      jpLabel: 'カラーとサイズ',
      title: 'Pilih Warna & Saiz Syar\'i',
      desc: 'Tukar warna pastel atau earth-tone terus pada kad produk. Klik "Lihat Detail" untuk semak labuh baju, jenis kain anti-jarang, dan panduan saiz.',
      accent: 'bg-[#EBC7BE] text-[#181715]',
      icon: CheckSquare,
    },
    {
      letter: 'C',
      jpLabel: 'バッグに追加',
      title: 'Tambah Ke Beg Belanja',
      desc: 'Tekan butang "Tambah Ke Beg" terus pada kad pakaian pilihan anda atau rujuk gaya padanan di Editorial Fit Check sebelum membuat bayaran.',
      accent: 'bg-[#8E977E] text-[#FAF9F6]',
      icon: PlusCircle,
    },
    {
      letter: 'D',
      jpLabel: 'お支払い完了',
      title: 'Bayar Selamat (Wise / Kad / COD)',
      desc: 'Buka "Beg Belanja" di bahagian atas kanan, masukkan kod baucar GENZ10, dan lengkapkan simulasi bayaran menggunakan Wise, Kad Kredit, atau Runner COD Brunei.',
      accent: 'bg-[#4A3B32] text-[#FAF9F6]',
      icon: ShoppingBag,
    },
  ];

  return (
    <section
      id="shopping-guide-section"
      className="w-full bg-[#FAF9F6] border-b border-[#181715]/12 py-14 px-6 lg:px-12"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#181715]/12">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono-code text-[#4A3B32]/75 uppercase tracking-widest mb-2">
              <span>Panduan Mudah A–D</span>
              <span aria-hidden="true">·</span>
              <span className="font-jp">お買い物の手順</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-[#181715] tracking-tight uppercase text-balance">
              Cara Mudah Membeli Di UmranStore
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#4A3B32]/85 max-w-md leading-relaxed">
            Pertama kali shopping di sini? Ikut 4 langkah ringkas dari A sampai D di bawah—lancar, jelas, dan terus siap.
          </p>
        </div>

        {/* 4-Step Swiss ABC Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.letter}
                className="p-6 bg-[#F3EFEA]/70 border border-[#181715]/14 flex flex-col justify-between hover:border-[#4A3B32] transition-all"
              >
                <div>
                  {/* Top Letter & Icon Header */}
                  <div className="flex items-center justify-between pb-4 border-b border-[#181715]/10 mb-5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-8 h-8 flex items-center justify-center text-sm font-mono-code font-black border border-[#181715]/20 ${step.accent}`}
                      >
                        {step.letter}
                      </span>
                      <span className="text-[10px] font-mono-code text-[#4A3B32]/65 uppercase tracking-wider">
                        Langkah {step.letter}
                      </span>
                    </div>
                    <Icon className="w-4 h-4 text-[#4A3B32]/65" />
                  </div>

                  {/* Step Title & Description */}
                  <div className="font-jp text-[10px] text-[#4A3B32]/55 mb-1">{step.jpLabel}</div>
                  <h3 className="text-base font-bold text-[#181715] uppercase mb-2.5 leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-xs text-[#4A3B32]/90 leading-relaxed">{step.desc}</p>
                </div>

                {/* Working Interactive Shortcuts per Step */}
                <div className="mt-6 pt-4 border-t border-[#181715]/10">
                  {step.letter === 'A' && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => onSelectCategory('muslimah')}
                        className="px-2.5 py-1.5 text-[11px] font-mono-code font-bold bg-[#FAF9F6] text-[#181715] border border-[#181715]/20 hover:bg-[#181715] hover:text-[#FAF9F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Muslimah
                      </button>
                      <button
                        onClick={() => onSelectCategory('muslimin')}
                        className="px-2.5 py-1.5 text-[11px] font-mono-code font-bold bg-[#FAF9F6] text-[#181715] border border-[#181715]/20 hover:bg-[#181715] hover:text-[#FAF9F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Muslimin
                      </button>
                      <button
                        onClick={() => onSelectCategory('hijab-aksesori')}
                        className="px-2.5 py-1.5 text-[11px] font-mono-code font-bold bg-[#FAF9F6] text-[#181715] border border-[#181715]/20 hover:bg-[#181715] hover:text-[#FAF9F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Hijab
                      </button>
                    </div>
                  )}

                  {step.letter === 'B' && (
                    <button
                      onClick={onScrollToCatalog}
                      className="text-[11px] font-mono-code font-bold text-[#181715] hover:text-[#4A3B32] flex items-center gap-1.5 cursor-pointer group"
                    >
                      <span>Semak Warna & Saiz di Katalog</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  )}

                  {step.letter === 'C' && (
                    <button
                      onClick={onScrollToLookbook}
                      className="text-[11px] font-mono-code font-bold text-[#181715] hover:text-[#4A3B32] flex items-center gap-1.5 cursor-pointer group"
                    >
                      <span>Lihat Inspirasi di Fit Check</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  )}

                  {step.letter === 'D' && (
                    <button
                      onClick={onOpenCart}
                      className="text-[11px] font-mono-code font-bold text-[#181715] hover:text-[#4A3B32] flex items-center gap-1.5 cursor-pointer group"
                    >
                      <span>Buka Beg Belanja Sekarang</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
