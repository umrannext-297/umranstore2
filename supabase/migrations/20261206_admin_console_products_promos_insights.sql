-- UmranStore Admin Console: Products, Promos, and Sales Insights Tables

-- 1. Products & Inventory table
create table if not exists public.products (
  id text primary key,
  code text not null unique,
  name text not null,
  jp_name text not null default '',
  category text not null default 'muslimah',
  subcategory text not null default '',
  fabric text not null default '',
  fit_scale text not null default 'Longgar Boxy',
  price_bnd numeric not null check (price_bnd > 0),
  original_price_bnd numeric,
  tag text,
  gsm integer,
  description text not null default '',
  malay_highlight text not null default '',
  syariat_notes text not null default '',
  fit_advice text not null default '',
  model_info text not null default '',
  colors jsonb not null default '[]'::jsonb,
  size_stocks jsonb not null default '{}'::jsonb,
  image_urls jsonb not null default '[]'::jsonb,
  graphic_type text not null default 'blouse',
  in_stock boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Promos / Vouchers table
create table if not exists public.promos (
  code text primary key,
  title text not null default '',
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric not null check (discount_value > 0),
  min_subtotal_bnd numeric not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Saved Sales Insights Archive table
create table if not exists public.sales_insights (
  id uuid primary key default gen_random_uuid(),
  period_label text not null,
  scope_label text not null,
  summary_text text not null,
  improvements_text text not null,
  recommendations_text text not null,
  metrics_snapshot jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Enable RLS & Grants
alter table public.products enable row level security;
alter table public.promos enable row level security;
alter table public.sales_insights enable row level security;

grant all on table public.products to service_role;
grant all on table public.promos to service_role;
grant all on table public.sales_insights to service_role;

grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;
grant select on table public.promos to anon, authenticated;
grant insert, update, delete on table public.promos to authenticated;
grant select, insert, delete on table public.sales_insights to authenticated;

-- 5. RLS Policies
drop policy if exists "products_select_public" on public.products;
create policy "products_select_public"
  on public.products for select to anon, authenticated
  using (true);

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert"
  on public.products for insert to authenticated
  with check ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update"
  on public.products for update to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'))
  with check ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete"
  on public.products for delete to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

drop policy if exists "promos_select_active_or_admin" on public.promos;
create policy "promos_select_active_or_admin"
  on public.promos for select to anon, authenticated
  using (is_active = true or (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

drop policy if exists "promos_admin_insert" on public.promos;
create policy "promos_admin_insert"
  on public.promos for insert to authenticated
  with check ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

drop policy if exists "promos_admin_update" on public.promos;
create policy "promos_admin_update"
  on public.promos for update to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'))
  with check ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

drop policy if exists "promos_admin_delete" on public.promos;
create policy "promos_admin_delete"
  on public.promos for delete to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

drop policy if exists "sales_insights_admin_all" on public.sales_insights;
create policy "sales_insights_admin_all"
  on public.sales_insights for all to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'))
  with check ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

-- 6. Seed default UmranStore products
insert into public.products (
  id, code, name, jp_name, category, subcategory, fabric, fit_scale,
  price_bnd, original_price_bnd, tag, gsm, description, malay_highlight,
  syariat_notes, fit_advice, model_info, colors, size_stocks, graphic_type, in_stock
) values
  ('umr-01', 'UMR-SCL-01', 'Butter Scallop Modest Shirt', 'バタースカラップ・モデストシャツ', 'muslimah', 'Kemeja Modest', 'Cotton Poplin', 'Longgar A-Line', 35, 45, 'KOLEKSI UTAMA', 230, 'Kemeja potongan longgar berlengan panjang dengan kemasan sulam tepi scallop lembut dan kolar tertutup kemas. Fabrik cotton poplin tebal 230GSM yang sejuk dan langsung tidak jarang di bawah cahaya matahari.', 'Warna butter yellow lembut yang tengah naik seri. Labuh tutup pinggul, tak payah pakai inner tebal pun dah selamat.', 'Labuh 76cm melepasi pinggul · Kolar tertutup penuh · Kain padat zero-sheer', 'Potongan relaxed A-line. Ambil saiz biasa untuk drape sopan dan selesa.', 'Model 163cm (52kg) pakai saiz S dengan tudung labuh.', '[{"name":"Butter Cream","hex":"#F3E398"},{"name":"Soft Peach","hex":"#F4D5C6"},{"name":"Ivory Chalk","hex":"#F3EFEA"}]'::jsonb, '{"XS":3,"S":4,"M":5,"L":4,"XL":3}'::jsonb, 'blouse', true),
  ('umr-02', 'UMR-KNT-02', 'Asymmetric Blush Modest Knitwear', 'アシンメトリー・モデストニット', 'muslimah', 'Knitwear', 'Heavy Knit Cotton', 'Longgar Modest', 42, 52, 'PILIHAN GEN Z', 310, 'Baju rajut lembut berpotongan longgar dengan perincian butang sisi asimetri dan kolar tinggi yang sopan. Tidak melekap pada bentuk badan dan sangat selesa dipakai ke kampus atau kafe.', 'Cutting dia memang tenang, tak melekap kat badan langsung. Warna dusty blush buat kulit nampak bersih.', 'Leher tinggi tutup aurat · Rajutan tebal 310GSM tidak melekap · Lengan penuh', 'Bahagian bahu jatuh lembut. Sesuai untuk gaya modest minimalis seharian.', 'Model 165cm pakai saiz M untuk efek extra loose.', '[{"name":"Dusty Blush","hex":"#EBC7BE"},{"name":"Oatmeal Sand","hex":"#DFD5C8"},{"name":"Espresso Dark","hex":"#4A3B32"}]'::jsonb, '{"S":3,"M":4,"L":3,"XL":2}'::jsonb, 'knit', true),
  ('umr-03', 'UMR-SKT-03', 'Espresso Pleated Modest Maxi Skirt', 'エスプレッソ・ロングスカート', 'muslimah', 'Skirt Labuh', 'Matte Twill + Lining', 'Labuh Zero-Slit', 45, 55, 'PALING LAKU', 270, 'Skirt labuh berlipat penuh hingga buku lali tanpa sebarang belahan (zero-slit). Diperbuat daripada fabrik matte twill berat 270GSM bersama lapisan dalam penuh untuk gerakan flowy yang terjaga.', 'Flowy elok bila melangkah, tapi tak melekat kat kaki bila ditiup angin. Terus rasa yakin jalan.', 'Labuh 100cm hingga buku lali · Tiada belahan (Zero-Slit) · Dilengkapi lining penuh', 'Pinggang separa elastik yang fleksibel. Padankan dengan blouse scallop atau knit.', 'Model 164cm pakai saiz M.', '[{"name":"Espresso Brown","hex":"#4A3B32"},{"name":"Warm Cream","hex":"#EDE6D8"},{"name":"Obsidian Ink","hex":"#232220"}]'::jsonb, '{"S":3,"M":5,"L":4,"XL":3}'::jsonb, 'skirt', true),
  ('umr-04', 'UMR-HJB-04', 'Kyoto Garden Shawl & Bawal Labuh', '京都・モデストヒジャブ', 'hijab-aksesori', 'Hijab Labuh', 'Cotton Voile-Silk', 'Bidang 55-60', 20, 28, 'BIDANG 55-60', 150, 'Koleksi tudung bawal labuh bidang 55/60 dan shawl bermotif geometri ringan serta warna polos earth-tone. Fabrik cotton voile-silk matte yang mudah dibentuk, sejuk, dan menutup dada dengan sempurna.', 'Awning auto jadi tanpa starch, labuh depan belakang tutup dada penuh. Ada corak fresh & warna neutral.', 'Labuh menutup dada & belakang · Fabrik legap tidak jarang · Gaya sopan tanpa tabarruj', 'Saiz 135cm x 135cm (Bidang 55+) atau Shawl 200cm x 75cm.', 'Digayakan menutup dada sepenuhnya mengikut garis panduan syariat.', '[{"name":"Terracotta Geo","hex":"#D97B59"},{"name":"Taupe Earth","hex":"#6E6359"},{"name":"Warm Butter","hex":"#F3E398"}]'::jsonb, '{"BIDANG 55":8,"BIDANG 60":6,"WIDE SHAWL":6}'::jsonb, 'hijab', true),
  ('umr-05', 'UMR-KRT-05', 'Longline Boxy Kurta Tee 300GSM', 'ロングライン・ボクシークルタ', 'muslimin', 'Kurta Tee', 'Heavy Cotton 300GSM', 'Drop-Shoulder Boxy', 29, 38, 'SOLAT-READY', 300, 'T-shirt potongan boxy panjang khas untuk lelaki Muslim Gen Z. Kolar mandarin minimalis dengan belahan tepi kemas serta labuh tambahan di belakang supaya aurat terjaga sempurna ketika rukuk dan sujud.', 'Kain berat 300GSM tak melekap peluh. Paling penting, labuh baju tak terselak bila solat atau duduk.', '100% Cotton (tiada sutera) · Labuh tutup pinggul waktu rukuk · Longgar & kemas', 'Potongan Japanese drop-shoulder boxy. Boleh terus bawa solat Jumaat atau santai.', 'Model 179cm (70kg) pakai saiz L.', '[{"name":"Sage Matcha","hex":"#8E977E"},{"name":"Sandstone","hex":"#DDD4C6"},{"name":"Charcoal Black","hex":"#232220"}]'::jsonb, '{"S":4,"M":5,"L":5,"XL":4,"2XL":3}'::jsonb, 'kurta', true),
  ('umr-06', 'UMR-PLT-06', 'Tokyo Pleated Loose-Fit Trousers', '東京プリーツ・ルーズパンツ', 'unisex', 'Seluar Wide-Leg', 'Matte Cotton Twill', 'Wide-Leg Longgar', 48, 58, 'DROP 04', 260, 'Seluar berlipat dua (double pleat) berpotongan lebar dan longgar untuk lelaki dan wanita. Diperbuat daripada matte cotton twill yang tidak mengikut bentuk kaki, selesa bergerak dan mudah ambil wuduk.', 'Seluar straight-wide paling selesa. Tak ketat kat peha atau betis, senang nak lipat masa ambil wuduk.', 'Potongan longgar tidak bentuk kaki · Labuh penuh tutup aurat · Mesra wuduk', 'Pinggang elastik di belakang. Lelaki dan wanita boleh gayakan dengan tenang.', 'Model Lelaki 180cm pakai saiz L, Model Wanita 165cm pakai saiz S.', '[{"name":"Espresso Dark","hex":"#4A3B32"},{"name":"Warm Khaki","hex":"#CBBBA4"},{"name":"Obsidian Ink","hex":"#232220"}]'::jsonb, '{"S":3,"M":4,"L":4,"XL":3}'::jsonb, 'pants', true),
  ('umr-07', 'UMR-NRG-07', 'Swiss Noragi Long Modest Outerwear', '野良着・ロングアウター', 'outerwear', 'Outerwear Labuh', 'Heavy Canvas Twill', 'Unisex Labuh', 62, 75, 'EDISI TERHAD', 340, 'Jaket kimono moden berpotongan labuh melepasi pinggul dengan butang tersembunyi dan poket simetri Swiss. Direka khas sebagai lapisan luar sopan yang memberi struktur kemas kepada mana-mana outfit kasual.', 'Sarung atas kemeja atau tee terus nampak smart. Potongan labuh tutup punggung dengan gaya Tokyo.', 'Labuh 85cm tutup pinggul · Lengan penuh · Lapisan luar anti-melekap', 'Unisex cutting. Sesuai dipakai oleh muslimin dan muslimah untuk layering kemas.', 'Model 174cm pakai saiz M.', '[{"name":"Matcha Olive","hex":"#7D876E"},{"name":"Espresso Earth","hex":"#4A3B32"},{"name":"Chalk Cream","hex":"#EAE4DA"}]'::jsonb, '{"S":2,"M":3,"L":3,"XL":2}'::jsonb, 'jacket', true),
  ('umr-08', 'UMR-BAG-08', 'Kanvas Everyday Modest Tote', 'ミニマル・キャンバストート', 'hijab-aksesori', 'Beg & Aksesori', 'Organic Canvas 16oz', 'One Size', 24, 30, 'ESSENTIAL', 450, 'Beg kanvas organik 16oz dengan tipografi minimalis Swiss dan ruang dalaman luas untuk Al-Quran kecil, telekung travel, laptop 16-inci, serta botol air.', 'Tahan lasak betul, muat telekung travel dengan laptop sekali gus. Warna neutral masuk semua baju.', 'Reka bentuk bersih minimalis · Muat kelengkapan solat travel & buku', 'One Size (44cm x 37cm x 12cm). Tali bahu lebar yang selesa.', 'Unisex size universal.', '[{"name":"Raw Oatmeal","hex":"#ECE6DC"},{"name":"Espresso Trim","hex":"#4A3B32"}]'::jsonb, '{"FREE SIZE":16}'::jsonb, 'tote', true)
on conflict (id) do nothing;

-- 7. Seed default promos
insert into public.promos (code, title, discount_type, discount_value, min_subtotal_bnd, is_active) values
  ('GENZ10', 'Diskaun Pelajar & Gen Z 10%', 'percent', 10, 0, true),
  ('UMRANVIBES', 'BaucarDrop Khas BND 8', 'fixed', 8, 30, true),
  ('VIP5', 'Baucar VIP Newsletter BND 5', 'fixed', 5, 0, true)
on conflict (code) do nothing;
