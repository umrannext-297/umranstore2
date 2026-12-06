import React from 'react';

export const AnnouncementBar: React.FC = () => {
  const announcements = [
    '100% KEDAI ONLINE · PENGHANTARAN TERUS DARI WAREHOUSE BRUNEI',
    '100% PATUH SYARIAT — LABUH TUTUP PINGGUL · ZERO-SHEER · LONGGAR',
    'FREE RUNNER DELIVERY BRUNEI-MUARA ATAS BND 50',
    'GUNA KOD "GENZ10" UNTUK DISKAUN 10% ORDER PERTAMA',
    'PILIHAN SELF-PICKUP DI WAREHOUSE BERIBI, BSB DISEDIAKAN',
    'PEMBAYARAN MUDAH MELALUI WISE, KAD KREDIT & COD (PROTOTAIP)',
  ];

  return (
    <div className="w-full bg-[#3B2F28] text-[#FAF9F6] text-[11px] font-mono-code border-b border-[#181715]/10 overflow-hidden py-2 select-none">
      <div className="animate-marquee whitespace-nowrap flex items-center gap-8">
        {announcements.concat(announcements).map((text, i) => (
          <div key={i} className="flex items-center gap-4">
            <span className="tracking-widest uppercase">{text}</span>
            <span className="text-[#F3E398]/70">·</span>
            <span className="font-jp text-[#F3E398]/80 text-[10px]">ウムラン</span>
            <span className="text-[#F3E398]/70">·</span>
          </div>
        ))}
      </div>
    </div>
  );
};
