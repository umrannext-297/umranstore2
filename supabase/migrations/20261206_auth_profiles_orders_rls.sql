-- UmranStore2 Auth, Profiles, Orders User Link, and RLS Policies
-- Safe & idempotent migration for project ghzqxzmlqlnhzcwecclf

-- 1. User profiles table linked to auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text not null default '',
  default_address text not null default '',
  preferred_shipping text not null default 'brunei-muara',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Link orders to authenticated user
alter table public.orders
  add column if not exists user_id uuid references auth.users(id) on delete set null;

-- 3. Helpful indexes for queries & RLS performance
create index if not exists orders_user_id_idx on public.orders(user_id);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists order_items_order_id_idx on public.order_items(order_id);

-- 4. Keep updated_at current on profile updates
create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_profile_updated_at();

-- 5. Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- 6. Explicit Data API grants
grant usage on schema public to anon, authenticated, service_role;
grant all on table public.profiles to service_role;
grant all on table public.orders to service_role;
grant all on table public.order_items to service_role;
grant all on table public.newsletter_subscribers to service_role;
grant select, insert, update on public.profiles to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select on public.newsletter_subscribers to authenticated;

-- 7. RLS Policies for public.profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (
    (select auth.uid()) = id
    or (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  );

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and (
      role = 'customer'
      or (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
    )
  );

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles
  for update
  to authenticated
  using (
    (select auth.uid()) = id
    or (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  )
  with check (
    (
      (select auth.uid()) = id
      and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    )
    or (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  );

-- 8. RLS Policies for public.orders (inserts done server-side via service_role)
drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin"
  on public.orders
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  );

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin"
  on public.orders
  for update
  to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'))
  with check ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

-- 9. RLS Policies for public.order_items
drop policy if exists "order_items_select_own_or_admin" on public.order_items;
create policy "order_items_select_own_or_admin"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.order_id = order_items.order_id
        and (
          o.user_id = (select auth.uid())
          or (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
        )
    )
  );

-- 10. RLS Policies for public.newsletter_subscribers
drop policy if exists "newsletter_insert_public" on public.newsletter_subscribers;
create policy "newsletter_insert_public"
  on public.newsletter_subscribers
  for insert
  to anon, authenticated
  with check (email is not null and length(trim(email)) >= 5);

drop policy if exists "newsletter_select_admin" on public.newsletter_subscribers;
create policy "newsletter_select_admin"
  on public.newsletter_subscribers
  for select
  to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));
