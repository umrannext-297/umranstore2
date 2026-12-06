import React from 'react';
import { REVIEWS } from '../data/products';
import { Star, CheckCircle2 } from 'lucide-react';

export const SocialReviews: React.FC = () => {
  return (
    <section className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#181715]/12">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-code text-[#4A3B32]/70 uppercase tracking-widest mb-2">
            <span>04. Komuniti & Testimoni</span>
            <span aria-hidden="true">·</span>
            <span className="font-jp">レビューと評価</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-[#181715] tracking-tight uppercase text-balance">
            Kata Komuniti Modest Gen Z
          </h2>
          <p className="text-sm text-[#4A3B32]/85 mt-1">
            Lebih 1,800+ pesanan dihantar terus dari warehouse Brunei ke seluruh Daerah Brunei-Muara, Tutong, Belait & Temburong.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-[#3B2F28] text-[#FAF9F6] px-5 py-3 border border-[#181715] font-mono-code text-xs shrink-0">
          <div>
            <div className="flex items-center gap-1 text-[#F3E398]">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-3.5 h-3.5 fill-[#F3E398] text-[#F3E398]" />
              ))}
            </div>
            <span className="font-bold text-sm block mt-0.5 tabular-nums">4.9 / 5.0 RATING</span>
          </div>
          <div className="border-l border-white/20 pl-4 text-[#FAF9F6]/80 text-[11px]">
            <span>98.4% Pelanggan Puas Hati</span>
          </div>
        </div>
      </div>

      {/* Reviews Grid */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {REVIEWS.map((rev) => (
          <div
            key={rev.id}
            className="p-6 bg-[#FAF9F6] border border-[#181715]/14 flex flex-col justify-between hover:border-[#4A3B32] transition-all"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#181715]/10 mb-4">
                <div className="flex items-center gap-0.5">
                  {[...Array(rev.rating)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-[#4A3B32] text-[#4A3B32]" />
                  ))}
                </div>
                <span className="text-[10px] font-mono-code text-[#4A3B32]/60">{rev.date}</span>
              </div>

              <p className="text-xs text-[#181715]/85 leading-relaxed mb-4">
                "{rev.comment}"
              </p>
            </div>

            <div className="pt-4 border-t border-[#181715]/10">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#181715]">
                <span>{rev.author}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5F7161] shrink-0" />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono-code text-[#4A3B32]/65 mt-1 gap-2">
                <span className="truncate">{rev.location}</span>
                <span className="truncate max-w-[120px]">{rev.item}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
