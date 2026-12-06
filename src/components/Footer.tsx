import React, { useState } from 'react';
import { ArrowRight, Check, Package, Globe } from 'lucide-react';
import { CurrencyCode } from '../utils/currency';

interface FooterProps {
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onOpenLegal?: (page: 'privacy' | 'terms') => void;
}

export const Footer: React.FC<FooterProps> = ({
  currency,
  onCurrencyChange,
  onOpenLegal,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [subscribeError, setSubscribeError] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setSubmitting(true);
    setSubscribeError('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setSubscribeError(data.error || 'Gagal melanggan buletin.');
        return;
      }
      setSubscribed(true);
    } catch {
      setSubscribeError('Ralat sambungan pelayan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="w-full bg-[#261F1B] text-[#FAF9F6] border-t border-[#181715]/20 pt-16 pb-12 px-6 lg:px-12 select-none">
      <div className="max-w-7xl mx-auto">
        {/* Top Newsletter & Manifesto Banner */}
        <div className="pb-12 border-b border-white/12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2 text-xs font-mono-code text-[#F3E398] uppercase tracking-widest mb-2">
              <span>VIP Drop Alerts</span>
              <span aria-hidden="true">·</span>
              <span className="font-jp">新着通知</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black tracking-tight uppercase">
              Akses Awal Koleksi Modest Terbaru.
            </h3>
            <p className="text-xs sm:text-sm text-[#FAF9F6]/75 mt-2 max-w-lg leading-relaxed">
              Daftar emel untuk terima makluman awal sebelum setiap drop dilancarkan kepada umum serta baucar BND 5 bagi pembelian pertama anda.
            </p>
          </div>

          <div className="lg:col-span-5">
            {subscribed ? (
              <div className="p-4 bg-[#3B2F28] border border-[#F3E398]/50 text-[#F3E398] text-xs font-mono-code flex items-center gap-3">
                <Check className="w-5 h-5 shrink-0" />
                <div>
                  <span className="font-bold block">PENDAFTARAN BERJAYA</span>
                  <span className="text-[11px] text-[#FAF9F6]/85">
                    Gunakan kod baucar <strong>VIP5</strong> semasa checkout.
                  </span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    placeholder="Masukkan emel anda..."
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="flex-1 px-4 py-3 bg-[#1B1613] text-xs font-mono-code border border-white/20 focus:border-[#F3E398] focus:outline-none placeholder:text-[#FAF9F6]/40"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 bg-[#F3E398] text-[#181715] hover:bg-[#EBDA82] text-xs font-mono-code font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-2 shrink-0 disabled:opacity-60"
                  >
                    <span>{submitting ? 'Menghantar...' : 'Langgan'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {subscribeError && (
                  <p className="text-[11px] font-mono-code text-red-300">{subscribeError}</p>
                )}
              </form>
            )}
          </div>
        </div>

        {/* 4-Column Swiss Grid Links */}
        <div className="py-12 border-b border-white/12 grid grid-cols-2 md:grid-cols-4 gap-8 text-xs font-mono-code">
          <div>
            <div className="text-[#FAF9F6] font-bold uppercase tracking-wider mb-4 pb-1 border-b border-white/12">
              WAREHOUSE BRUNEI (ONLINE)
            </div>
            <ul className="space-y-3 text-[#FAF9F6]/75 text-[11px]">
              <li className="flex items-start gap-2">
                <Package className="w-3.5 h-3.5 shrink-0 text-[#F3E398] mt-0.5" />
                <div>
                  <strong className="text-[#FAF9F6] block">100% Online Store</strong>
                  <span>Tiada kedai fizikal atau butik. Semua pesanan diproses terus dari pusat simpanan.</span>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Package className="w-3.5 h-3.5 shrink-0 text-[#F3E398] mt-0.5" />
                <div>
                  <strong className="text-[#FAF9F6] block">Warehouse Dispatch & Pickup</strong>
                  <span>Unit 12, Simpang 128, Kawasan Perindustrian Beribi, BSB BE1118, Brunei Darussalam</span>
                </div>
              </li>
            </ul>
          </div>

          <div>
            <div className="text-[#FAF9F6] font-bold uppercase tracking-wider mb-4 pb-1 border-b border-white/12">
              BANTUAN & SYARIAT
            </div>
            <ul className="space-y-2 text-[#FAF9F6]/75 text-[11px]">
              <li>
                <a href="#shopping-guide-section" className="hover:text-[#F3E398] transition-colors">
                  Panduan Membeli A–D
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-[#F3E398] transition-colors">
                  Standard Kain Zero-Sheer
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-[#F3E398] transition-colors">
                  Polisi Tukar Saiz 7 Hari
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-[#F3E398] transition-colors">
                  Wise, Kad Kredit & COD (Prototaip)
                </a>
              </li>
            </ul>
          </div>

          <div>
            <div className="text-[#FAF9F6] font-bold uppercase tracking-wider mb-4 pb-1 border-b border-white/12">
              KOLEKSI MODEST
            </div>
            <ul className="space-y-2 text-[#FAF9F6]/75 text-[11px]">
              <li>
                <a href="#catalog-section" className="hover:text-[#F3E398] transition-colors">
                  Drop 04 · Pastel & Earth-Tone
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-[#F3E398] transition-colors">
                  Siri Scallop & Asymmetric Knit
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-[#F3E398] transition-colors">
                  Kurta Tee Solat-Ready Muslimin
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-[#F3E398] transition-colors">
                  Hijab Bidang 55–60
                </a>
              </li>
            </ul>
          </div>

          <div>
            <div className="text-[#FAF9F6] font-bold uppercase tracking-wider mb-4 pb-1 border-b border-white/12">
              MATA WANG & PENYERAHAN
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[#FAF9F6]/80 text-[11px]">
                <Globe className="w-3.5 h-3.5 text-[#F3E398]" />
                <select
                  value={currency}
                  onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
                  aria-label="Pilih Mata Wang"
                  className="bg-[#1B1613] text-[#FAF9F6] text-[11px] p-2 border border-white/20 focus:outline-none cursor-pointer"
                >
                  <option value="BND">BND — Dolar Brunei (Utama)</option>
                  <option value="IDR">IDR — Rupiah Indonesia</option>
                  <option value="MYR">MYR — Ringgit Malaysia</option>
                </select>
              </div>
              <p className="text-[10px] text-[#FAF9F6]/55 leading-relaxed">
                Penghantaran pantas dari warehouse Beribi ke Brunei-Muara, Tutong, Kuala Belait & Temburong.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] font-mono-code text-[#FAF9F6]/45">
          <div className="flex items-center gap-2">
            <span>© 2026 UMRANSTORE</span>
            <span aria-hidden="true">·</span>
            <span className="font-jp">ウムランストア</span>
            <span aria-hidden="true">·</span>
            <span>ONLINE STORE · BRUNEI DARUSSALAM</span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="/privacy"
              onClick={(e) => {
                if (onOpenLegal) {
                  e.preventDefault();
                  onOpenLegal('privacy');
                }
              }}
              className="hover:text-[#FAF9F6]"
            >
              PRIVASI
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                if (onOpenLegal) {
                  e.preventDefault();
                  onOpenLegal('terms');
                }
              }}
              className="hover:text-[#FAF9F6]"
            >
              TERMA
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
