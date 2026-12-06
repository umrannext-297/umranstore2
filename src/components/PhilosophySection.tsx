import React from 'react';

export const PhilosophySection: React.FC = () => {
  const pillars = [
    {
      num: '01',
      title: 'Tutup Aurat Dengan Sempurna',
      jpTitle: '完全なアウラット保護',
      desc: 'Setiap baju muslimah direka berlengan penuh dengan labuh melepasi pinggul serta skirt tanpa belahan. Koleksi muslimin turut direka labuh supaya tidak tersingkap semasa rukuk dan sujud.',
      accent: 'bg-[#F3E398]',
    },
    {
      num: '02',
      title: 'Kain Padat Anti-Jarang',
      jpTitle: '透けない極厚生地',
      desc: 'Menggunakan fabrik cotton poplin 230GSM, rajut 310GSM, dan heavyweight cotton 300GSM yang legap serta bernafas selesa di bawah cuaca tropika Brunei & Borneo tanpa perlu lapisan rimas.',
      accent: 'bg-[#EBC7BE]',
    },
    {
      num: '03',
      title: 'Longgar & Anti-Tabarruj',
      jpTitle: '控えめな美しさ',
      desc: 'Mengangkat tema keseimbangan antara tren moden dan ketaatan: rona pastel lembut dan earth-tone yang tenang, potongan boxy longgar tanpa lekuk tubuh atau hiasan melampau.',
      accent: 'bg-[#8E977E] text-[#FAF9F6]',
    },
    {
      num: '04',
      title: 'Ketepatan Grid Swiss-Tokyo',
      jpTitle: 'スイスと東京の秩序',
      desc: 'Perincian tepi scallop kemas, butang asimetri minimalis, dan lipatan seluar yang rapi memastikan penampilan anda kekal berstruktur rapi dari pagi hingga malam.',
      accent: 'bg-[#4A3B32] text-[#FAF9F6]',
    },
  ];

  return (
    <section className="w-full bg-[#F3EFEA] border-y border-[#181715]/12 py-20 px-6 lg:px-12">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="max-w-2xl mb-14">
          <div className="flex items-center gap-2 text-xs font-mono-code text-[#4A3B32]/70 uppercase tracking-widest mb-2">
            <span>03. Manifesto Fesyen Muslim Gen Z</span>
            <span aria-hidden="true">·</span>
            <span className="font-jp">哲学と美学</span>
          </div>
          <h2 className="text-3xl md:text-5xl font-black text-[#181715] tracking-tight uppercase leading-tight text-balance">
            Antara Syariat Dan Tren Masa Kini
          </h2>
          <p className="text-base text-[#4A3B32]/90 mt-4 leading-relaxed">
            Fesyen bukan sekadar mengejar tular di media sosial sehingga mengorbankan prinsip agama.
            Di UmranStore, kreativiti reka bentuk moden dibina di atas batas syariat yang jelas—sopan, kemas, dan penuh keyakinan.
          </p>
        </div>

        {/* Swiss 4-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar) => (
            <div
              key={pillar.num}
              className="p-6 border border-[#181715]/14 bg-[#FAF9F6] flex flex-col justify-between hover:border-[#4A3B32] transition-all"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#181715]/10 mb-5">
                  <span className={`px-2 py-0.5 text-sm font-mono-code font-black border border-[#181715]/15 ${pillar.accent}`}>
                    {pillar.num}
                  </span>
                  <span className="font-jp text-xs text-[#4A3B32]/55">{pillar.jpTitle}</span>
                </div>
                <h3 className="text-lg font-bold text-[#181715] uppercase mb-3 leading-snug">
                  {pillar.title}
                </h3>
                <p className="text-xs text-[#4A3B32]/85 leading-relaxed">{pillar.desc}</p>
              </div>

              <div className="mt-8 pt-4 border-t border-[#181715]/10 flex items-center justify-between text-[10px] font-mono-code text-[#4A3B32]/60">
                <span>GARIS PANDUAN SYAR'I</span>
                <span>LULUS KUALITI</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
