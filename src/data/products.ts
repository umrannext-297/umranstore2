import heroModestImg from '../assets/images/hero_modest_genz_1796519699152.jpg';
import prodButterScallop from '../assets/images/prod_butter_scallop_1796519699751.jpg';
import prodBlushKnit from '../assets/images/prod_blush_knit_1796519700549.jpg';
import prodEspressoSkirt from '../assets/images/prod_espresso_skirt_1796519700440.jpg';
import prodKyotoHijab from '../assets/images/prod_kyoto_hijab_1796519700399.jpg';
import prodKurtaTee from '../assets/images/prod_kurta_tee_1796519700853.jpg';
import prodPleatedTrousers from '../assets/images/prod_pleated_trousers_1796519701431.jpg';
import prodNoragiCoat from '../assets/images/prod_noragi_coat_1796519701441.jpg';
import prodCanvasTote from '../assets/images/prod_canvas_tote_1796519702380.jpg';

export const HERO_EDITORIAL_IMAGE = heroModestImg;

export interface Product {
  id: string;
  code: string;
  name: string;
  jpName: string;
  category: 'muslimah' | 'muslimin' | 'unisex' | 'outerwear' | 'hijab-aksesori';
  price: number; // Base price in BND (Dolar Brunei)
  originalPrice?: number;
  tag?: string;
  gsm?: number;
  rating: number;
  reviewsCount: number;
  description: string;
  malayHighlight: string;
  syariatNotes: string;
  fitAdvice: string;
  modelInfo: string;
  colors: { name: string; hex: string }[];
  sizes: string[];
  inStock: boolean;
  stockCount: number;
  image: string;
  graphicType: 'blouse' | 'knit' | 'skirt' | 'hijab' | 'kurta' | 'jacket' | 'pants' | 'tote';
}

export const PRODUCTS: Product[] = [
  {
    id: 'umr-01',
    code: 'UMR-SCL-01',
    name: 'Butter Scallop Modest Shirt',
    jpName: 'バタースカラップ・モデストシャツ',
    category: 'muslimah',
    price: 35,
    originalPrice: 45,
    tag: 'KOLEKSI UTAMA',
    gsm: 230,
    rating: 4.9,
    reviewsCount: 142,
    description:
      'Kemeja potongan longgar berlengan panjang dengan kemasan sulam tepi scallop lembut dan kolar tertutup kemas. Fabrik cotton poplin tebal 230GSM yang sejuk dan langsung tidak jarang di bawah cahaya matahari.',
    malayHighlight:
      'Warna butter yellow lembut yang tengah naik seri. Labuh tutup pinggul, tak payah pakai inner tebal pun dah selamat.',
    syariatNotes: 'Labuh 76cm melepasi pinggul · Kolar tertutup penuh · Kain padat zero-sheer',
    fitAdvice: 'Potongan relaxed A-line. Ambil saiz biasa untuk drape sopan dan selesa.',
    modelInfo: 'Model 163cm (52kg) pakai saiz S dengan tudung labuh.',
    colors: [
      { name: 'Butter Cream', hex: '#F3E398' },
      { name: 'Soft Peach', hex: '#F4D5C6' },
      { name: 'Ivory Chalk', hex: '#F3EFEA' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    inStock: true,
    stockCount: 9,
    image: prodButterScallop,
    graphicType: 'blouse',
  },
  {
    id: 'umr-02',
    code: 'UMR-KNT-02',
    name: 'Asymmetric Blush Modest Knitwear',
    jpName: 'アシンメトリー・モデストニット',
    category: 'muslimah',
    price: 42,
    originalPrice: 52,
    tag: 'PILIHAN GEN Z',
    gsm: 310,
    rating: 5.0,
    reviewsCount: 96,
    description:
      'Baju rajut lembut berpotongan longgar dengan perincian butang sisi asimetri dan kolar tinggi yang sopan. Tidak melekap pada bentuk badan dan sangat selesa dipakai ke kampus atau kafe.',
    malayHighlight:
      'Cutting dia memang tenang, tak melekap kat badan langsung. Warna dusty blush buat kulit nampak bersih.',
    syariatNotes: 'Leher tinggi tutup aurat · Rajutan tebal 310GSM tidak melekap · Lengan penuh',
    fitAdvice: 'Bahagian bahu jatuh lembut. Sesuai untuk gaya modest minimalis seharian.',
    modelInfo: 'Model 165cm pakai saiz M untuk efek extra loose.',
    colors: [
      { name: 'Dusty Blush', hex: '#EBC7BE' },
      { name: 'Oatmeal Sand', hex: '#DFD5C8' },
      { name: 'Espresso Dark', hex: '#4A3B32' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    inStock: true,
    stockCount: 6,
    image: prodBlushKnit,
    graphicType: 'knit',
  },
  {
    id: 'umr-03',
    code: 'UMR-SKT-03',
    name: 'Espresso Pleated Modest Maxi Skirt',
    jpName: 'エスプレッソ・ロングスカート',
    category: 'muslimah',
    price: 45,
    originalPrice: 55,
    tag: 'PALING LAKU',
    gsm: 270,
    rating: 4.9,
    reviewsCount: 118,
    description:
      'Skirt labuh berlipat penuh hingga buku lali tanpa sebarang belahan (zero-slit). Diperbuat daripada fabrik matte twill berat 270GSM bersama lapisan dalam penuh untuk gerakan flowy yang terjaga.',
    malayHighlight:
      'Flowy elok bila melangkah, tapi tak melekat kat kaki bila ditiup angin. Terus rasa yakin jalan.',
    syariatNotes: 'Labuh 100cm hingga buku lali · Tiada belahan (Zero-Slit) · Dilengkapi lining penuh',
    fitAdvice: 'Pinggang separa elastik yang fleksibel. Padankan dengan blouse scallop atau knit.',
    modelInfo: 'Model 164cm pakai saiz M.',
    colors: [
      { name: 'Espresso Brown', hex: '#4A3B32' },
      { name: 'Warm Cream', hex: '#EDE6D8' },
      { name: 'Obsidian Ink', hex: '#232220' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    inStock: true,
    stockCount: 7,
    image: prodEspressoSkirt,
    graphicType: 'skirt',
  },
  {
    id: 'umr-04',
    code: 'UMR-HJB-04',
    name: 'Kyoto Garden Shawl & Bawal Labuh',
    jpName: '京都・モデストヒジャブ',
    category: 'hijab-aksesori',
    price: 20,
    originalPrice: 28,
    tag: 'BIDANG 55-60',
    gsm: 150,
    rating: 4.9,
    reviewsCount: 214,
    description:
      'Koleksi tudung bawal labuh bidang 55/60 dan shawl bermotif geometri ringan serta warna polos earth-tone. Fabrik cotton voile-silk matte yang mudah dibentuk, sejuk, dan menutup dada dengan sempurna.',
    malayHighlight:
      'Awning auto jadi tanpa starch, labuh depan belakang tutup dada penuh. Ada corak fresh & warna neutral.',
    syariatNotes: 'Labuh menutup dada & belakang · Fabrik legap tidak jarang · Gaya sopan tanpa tabarruj',
    fitAdvice: 'Saiz 135cm x 135cm (Bidang 55+) atau Shawl 200cm x 75cm.',
    modelInfo: 'Digayakan menutup dada sepenuhnya mengikut garis panduan syariat.',
    colors: [
      { name: 'Terracotta Geo', hex: '#D97B59' },
      { name: 'Taupe Earth', hex: '#6E6359' },
      { name: 'Warm Butter', hex: '#F3E398' },
    ],
    sizes: ['BIDANG 55', 'BIDANG 60', 'WIDE SHAWL'],
    inStock: true,
    stockCount: 18,
    image: prodKyotoHijab,
    graphicType: 'hijab',
  },
  {
    id: 'umr-05',
    code: 'UMR-KRT-05',
    name: 'Longline Boxy Kurta Tee 300GSM',
    jpName: 'ロングライン・ボクシークルタ',
    category: 'muslimin',
    price: 29,
    originalPrice: 38,
    tag: 'SOLAT-READY',
    gsm: 300,
    rating: 4.9,
    reviewsCount: 155,
    description:
      'T-shirt potongan boxy panjang khas untuk lelaki Muslim Gen Z. Kolar mandarin minimalis dengan belahan tepi kemas serta labuh tambahan di belakang supaya aurat terjaga sempurna ketika rukuk dan sujud.',
    malayHighlight:
      'Kain berat 300GSM tak melekap peluh. Paling penting, labuh baju tak terselak bila solat atau duduk.',
    syariatNotes: '100% Cotton (tiada sutera) · Labuh tutup pinggul waktu rukuk · Longgar & kemas',
    fitAdvice: 'Potongan Japanese drop-shoulder boxy. Boleh terus bawa solat Jumaat atau santai.',
    modelInfo: 'Model 179cm (70kg) pakai saiz L.',
    colors: [
      { name: 'Sage Matcha', hex: '#8E977E' },
      { name: 'Sandstone', hex: '#DDD4C6' },
      { name: 'Charcoal Black', hex: '#232220' },
    ],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    inStock: true,
    stockCount: 12,
    image: prodKurtaTee,
    graphicType: 'kurta',
  },
  {
    id: 'umr-06',
    code: 'UMR-PLT-06',
    name: 'Tokyo Pleated Loose-Fit Trousers',
    jpName: '東京プリーツ・ルーズパンツ',
    category: 'unisex',
    price: 48,
    originalPrice: 58,
    tag: 'DROP 04',
    gsm: 260,
    rating: 5.0,
    reviewsCount: 109,
    description:
      'Seluar berlipat dua (double pleat) berpotongan lebar dan longgar untuk lelaki dan wanita. Diperbuat daripada matte cotton twill yang tidak mengikut bentuk kaki, selesa bergerak dan mudah ambil wuduk.',
    malayHighlight:
      'Seluar straight-wide paling selesa. Tak ketat kat peha atau betis, senang nak lipat masa ambil wuduk.',
    syariatNotes: 'Potongan longgar tidak bentuk kaki · Labuh penuh tutup aurat · Mesra wuduk',
    fitAdvice: 'Pinggang elastik di belakang. Lelaki dan wanita boleh gayakan dengan tenang.',
    modelInfo: 'Model Lelaki 180cm pakai saiz L, Model Wanita 165cm pakai saiz S.',
    colors: [
      { name: 'Espresso Dark', hex: '#4A3B32' },
      { name: 'Warm Khaki', hex: '#CBBBA4' },
      { name: 'Obsidian Ink', hex: '#232220' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    inStock: true,
    stockCount: 8,
    image: prodPleatedTrousers,
    graphicType: 'pants',
  },
  {
    id: 'umr-07',
    code: 'UMR-NRG-07',
    name: 'Swiss Noragi Long Modest Outerwear',
    jpName: '野良着・ロングアウター',
    category: 'outerwear',
    price: 62,
    originalPrice: 75,
    tag: 'EDISI TERHAD',
    gsm: 340,
    rating: 4.8,
    reviewsCount: 74,
    description:
      'Jaket kimono moden berpotongan labuh melepasi pinggul dengan butang tersembunyi dan poket simetri Swiss. Direka khas sebagai lapisan luar sopan yang memberi struktur kemas kepada mana-mana outfit kasual.',
    malayHighlight:
      'Sarung atas kemeja atau tee terus nampak smart. Potongan labuh tutup punggung dengan gaya Tokyo.',
    syariatNotes: 'Labuh 85cm tutup pinggul · Lengan penuh · Lapisan luar anti-melekap',
    fitAdvice: 'Unisex cutting. Sesuai dipakai oleh muslimin dan muslimah untuk layering kemas.',
    modelInfo: 'Model 174cm pakai saiz M.',
    colors: [
      { name: 'Matcha Olive', hex: '#7D876E' },
      { name: 'Espresso Earth', hex: '#4A3B32' },
      { name: 'Chalk Cream', hex: '#EAE4DA' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    inStock: true,
    stockCount: 5,
    image: prodNoragiCoat,
    graphicType: 'jacket',
  },
  {
    id: 'umr-08',
    code: 'UMR-BAG-08',
    name: 'Kanvas Everyday Modest Tote',
    jpName: 'ミニマル・キャンバストート',
    category: 'hijab-aksesori',
    price: 24,
    originalPrice: 30,
    tag: 'ESSENTIAL',
    gsm: 450,
    rating: 4.9,
    reviewsCount: 184,
    description:
      'Beg kanvas organik 16oz dengan tipografi minimalis Swiss dan ruang dalaman luas untuk Al-Quran kecil, telekung travel, laptop 16-inci, serta botol air.',
    malayHighlight:
      'Tahan lasak betul, muat telekung travel dengan laptop sekali gus. Warna neutral masuk semua baju.',
    syariatNotes: 'Reka bentuk bersih minimalis · Muat kelengkapan solat travel & buku',
    fitAdvice: 'One Size (44cm x 37cm x 12cm). Tali bahu lebar yang selesa.',
    modelInfo: 'Unisex size universal.',
    colors: [
      { name: 'Raw Oatmeal', hex: '#ECE6DC' },
      { name: 'Espresso Trim', hex: '#4A3B32' },
    ],
    sizes: ['FREE SIZE'],
    inStock: true,
    stockCount: 16,
    image: prodCanvasTote,
    graphicType: 'tote',
  },
];

export const LOOKBOOK_SETS = [
  {
    id: 'look-01',
    title: '01. Soft Pastel Modest Ensemble',
    jpSubtitle: 'パステル・モデスト',
    description:
      'Diinspirasikan terus daripada gaya modest Gen Z masa kini: Butter Scallop Shirt dipadankan dengan Espresso Pleated Maxi Skirt dan tudung bawal bidang 55 bercorak lembut.',
    primaryItems: ['umr-01', 'umr-03', 'umr-04'],
    tags: ['Tutup Aurat Penuh', 'Pastel Gen Z', 'Zero-Sheer'],
  },
  {
    id: 'look-02',
    title: '02. Asymmetric Blush & Earth Layer',
    jpSubtitle: 'アシンメトリー・レイヤー',
    description:
      'Knitwear Dusty Blush berpotongan longgar dilapis bersama Swiss Noragi Outerwear dan seluar wide-leg espresso. Sopan ke kampus, kemas ke acara santai.',
    primaryItems: ['umr-02', 'umr-06', 'umr-07'],
    tags: ['Anti-Ketat', 'Earth Tone', 'Kampus & Kafe'],
  },
  {
    id: 'look-03',
    title: '03. Solat-Ready Swiss-Tokyo Street',
    jpSubtitle: '礼拝対応ストリート',
    description:
      'Kombinasi khas Muslimin Gen Z: Longline Boxy Kurta Tee 300GSM berwarna Matcha Sage bersama Tokyo Pleated Loose Trousers dan Kanvas Everyday Tote.',
    primaryItems: ['umr-05', 'umr-06', 'umr-08'],
    tags: ['Mesra Wuduk', 'Labuh Rukuk', '100% Cotton'],
  },
];

export const REVIEWS = [
  {
    id: 'rev-01',
    author: 'Dayang Nurin (@nurin.modest)',
    location: 'Gadong, Brunei-Muara',
    item: 'Butter Scallop Modest Shirt',
    rating: 5,
    date: '2 hari lepas',
    comment:
      'Suka sangat warna butter yellow dia, lembut betul! Kain tebal langsung tak jarang, labuh memang tutup pinggul. Runner hantar dari warehouse Beribi pun laju.',
    verified: true,
  },
  {
    id: 'rev-02',
    author: 'Awang Haziq (@haziq_fit)',
    location: 'Kiulap, BSB',
    item: 'Longline Boxy Kurta Tee 300GSM',
    rating: 5,
    date: 'Semalam',
    comment:
      'Akhirnya jumpa tee lelaki cutting streetwear yang tak singkat bila rukuk. Kain 300GSM sejuk dan kemas. Terus boleh sarung pergi masjid Jumaat.',
    verified: true,
  },
  {
    id: 'rev-03',
    author: 'Izzati Humaira (@humairastyles)',
    location: 'Kuala Belait',
    item: 'Asymmetric Blush Modest Knitwear',
    rating: 5,
    date: '3 hari lepas',
    comment:
      'Tak melekap langsung kat badan walaupun knitwear! Leher tinggi kemas, butang tepi tu bagi vibe mahal tanpa nampak over atau tabarruj. Berbaloi sangat.',
    verified: true,
  },
  {
    id: 'rev-04',
    author: 'Siti Khadijah (@khadijah.ootd)',
    location: 'Tutong',
    item: 'Espresso Pleated Modest Maxi Skirt',
    rating: 5,
    date: 'Minggu lepas',
    comment:
      'Lining penuh dan zero-slit! Susah nak cari skirt wide pleated yang betul-betul labuh dan tak nampak bentuk kaki. Padan dengan shawl Kyoto tu terus lengkap OOTD.',
    verified: true,
  },
];
