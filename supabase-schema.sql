-- House of Chic Thrift — Supabase Setup SQL
-- Paste and run this entire script in the Supabase SQL Editor.
-- It is idempotent and safe to re-run.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  price integer not null check (price >= 0),
  size text,
  brand text,
  condition text,
  category_id uuid references public.categories(id) on delete set null,
  description text,
  status text not null default 'available' check (status in ('available', 'reserved', 'sold', 'hidden')),
  images text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id uuid primary key default gen_random_uuid(),
  bank_name text,
  account_name text,
  account_number text,
  reservation_minutes integer not null default 60 check (reservation_minutes >= 5),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  delivery_enabled boolean not null default true,
  pickup_enabled boolean not null default true,
  whatsapp_number text,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_name text not null,
  phone text not null,
  email text,
  delivery_method text not null check (delivery_method in ('delivery', 'pickup')),
  address text,
  city text,
  state text,
  subtotal integer not null check (subtotal >= 0),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  total integer not null check (total >= 0),
  status text not null default 'pending_payment' check (
    status in (
      'pending_payment',
      'awaiting_verification',
      'confirmed',
      'shipped',
      'completed',
      'rejected',
      'expired',
      'cancelled'
    )
  ),
  expires_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete restrict,
  name text not null,
  price integer not null check (price >= 0),
  size text,
  created_at timestamptz not null default now()
);

create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  file_path text not null,
  sender_name text,
  transfer_at timestamptz,
  amount numeric,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_products_status_created on public.products (status, created_at desc);
create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_orders_status_created on public.orders (status, created_at desc);
create index if not exists idx_orders_ref_phone on public.orders (reference, phone);
create index if not exists idx_orders_pending_expires on public.orders (expires_at) where status = 'pending_payment';
create index if not exists idx_order_items_order on public.order_items (order_id);
create index if not exists idx_order_items_product on public.order_items (product_id);
create index if not exists idx_receipts_order on public.receipts (order_id, created_at desc);

-- updated_at triggers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_settings_updated_at on public.settings;
create trigger trg_settings_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Grants, Admin helper & Row Level Security
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

revoke all on table
  public.categories,
  public.products,
  public.admins,
  public.settings,
  public.orders,
  public.order_items,
  public.receipts
from public, anon, authenticated;

-- Public storefront only needs read access to categories & non-hidden products (RLS enforces status <> 'hidden')
grant select on table public.categories, public.products to anon, authenticated;

-- Server-only service_role handles admin mutations, checkout, receipts, and settings
grant select, insert, update, delete on table
  public.categories,
  public.products,
  public.admins,
  public.settings,
  public.orders,
  public.order_items,
  public.receipts
to service_role;

grant usage, select on all sequences in schema public to service_role;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.admins enable row level security;
alter table public.settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.receipts enable row level security;

-- Categories: public read, admin manage
drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Products: public read non-hidden, admin manage all
drop policy if exists "Public can read visible products" on public.products;
create policy "Public can read visible products"
  on public.products for select
  to anon, authenticated
  using (status <> 'hidden');

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
  on public.products for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Admins: signed-in users can check their own admin row
drop policy if exists "Users can read own admin record" on public.admins;
create policy "Users can read own admin record"
  on public.admins for select
  to authenticated
  using (auth.uid() = user_id);

-- Settings: admin read/update (public server pages read via service role)
drop policy if exists "Admins manage settings" on public.settings;
create policy "Admins manage settings"
  on public.settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Orders, Order Items, Receipts: admin read (writes go through RPCs / service role)
drop policy if exists "Admins read orders" on public.orders;
create policy "Admins read orders"
  on public.orders for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins read order items" on public.order_items;
create policy "Admins read order items"
  on public.order_items for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins read receipts" on public.receipts;
create policy "Admins read receipts"
  on public.receipts for select
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. RPC Functions
-- ---------------------------------------------------------------------------

create or replace function public.release_expired()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_released_orders integer := 0;
begin
  with expired_orders as (
    update public.orders
    set status = 'expired'
    where status = 'pending_payment'
      and expires_at is not null
      and expires_at < now()
    returning id
  ),
  released_products as (
    update public.products p
    set status = 'available'
    where p.status = 'reserved'
      and exists (
        select 1
        from public.order_items oi
        join expired_orders eo on eo.id = oi.order_id
        where oi.product_id = p.id
      )
      and not exists (
        select 1
        from public.order_items oi2
        join public.orders o2 on o2.id = oi2.order_id
        where oi2.product_id = p.id
          and o2.status in ('pending_payment', 'awaiting_verification')
      )
  )
  select count(*) into v_released_orders from expired_orders;

  return v_released_orders;
end;
$$;

create or replace function public.place_order(
  p_customer_name text,
  p_phone text,
  p_email text,
  p_delivery_method text,
  p_address text,
  p_city text,
  p_state text,
  p_product_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
  v_settings public.settings%rowtype;
  v_available_count integer;
  v_subtotal integer;
  v_delivery_fee integer;
  v_total integer;
  v_reference text;
  v_order_id uuid;
  v_expires_at timestamptz;
begin
  select array_agg(distinct id order by id)
  into v_ids
  from unnest(coalesce(p_product_ids, '{}')) as id;

  if v_ids is null or array_length(v_ids, 1) is null or array_length(v_ids, 1) = 0 then
    raise exception 'INVALID_CART';
  end if;

  select * into v_settings from public.settings limit 1;
  if not found then
    raise exception 'SETTINGS_MISSING';
  end if;

  if p_delivery_method = 'delivery' and not v_settings.delivery_enabled then
    raise exception 'DELIVERY_DISABLED';
  end if;
  if p_delivery_method = 'pickup' and not v_settings.pickup_enabled then
    raise exception 'PICKUP_DISABLED';
  end if;
  if p_delivery_method not in ('delivery', 'pickup') then
    raise exception 'INVALID_CART';
  end if;

  perform public.release_expired();

  -- Lock products in deterministic order to avoid deadlocks
  perform 1
  from public.products
  where id = any(v_ids)
  order by id
  for update;

  select count(*), coalesce(sum(price), 0)
  into v_available_count, v_subtotal
  from public.products
  where id = any(v_ids)
    and status = 'available';

  if v_available_count <> array_length(v_ids, 1) then
    raise exception 'ITEM_UNAVAILABLE';
  end if;

  v_delivery_fee := case when p_delivery_method = 'delivery' then coalesce(v_settings.delivery_fee, 0) else 0 end;
  v_total := v_subtotal + v_delivery_fee;
  v_expires_at := now() + make_interval(mins => greatest(coalesce(v_settings.reservation_minutes, 60), 5));

  loop
    v_reference := 'HCT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.orders where reference = v_reference);
  end loop;

  insert into public.orders (
    reference,
    customer_name,
    phone,
    email,
    delivery_method,
    address,
    city,
    state,
    subtotal,
    delivery_fee,
    total,
    status,
    expires_at
  )
  values (
    v_reference,
    p_customer_name,
    p_phone,
    nullif(trim(coalesce(p_email, '')), ''),
    p_delivery_method,
    case when p_delivery_method = 'delivery' then p_address else null end,
    case when p_delivery_method = 'delivery' then p_city else null end,
    case when p_delivery_method = 'delivery' then p_state else null end,
    v_subtotal,
    v_delivery_fee,
    v_total,
    'pending_payment',
    v_expires_at
  )
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, name, price, size)
  select v_order_id, p.id, p.name, p.price, p.size
  from public.products p
  where p.id = any(v_ids);

  update public.products
  set status = 'reserved'
  where id = any(v_ids);

  return jsonb_build_object('id', v_order_id, 'reference', v_reference);
end;
$$;

create or replace function public.submit_receipt(
  p_order_id uuid,
  p_file_path text,
  p_sender_name text,
  p_transfer_at timestamptz,
  p_amount numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select status into v_status
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if v_status not in ('pending_payment', 'awaiting_verification') then
    raise exception 'ORDER_CLOSED';
  end if;

  insert into public.receipts (order_id, file_path, sender_name, transfer_at, amount)
  values (p_order_id, p_file_path, p_sender_name, p_transfer_at, p_amount);

  update public.orders
  set status = 'awaiting_verification'
  where id = p_order_id;
end;
$$;

create or replace function public.confirm_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  if auth.role() <> 'service_role' and not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  select status into v_status
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if v_status not in ('pending_payment', 'awaiting_verification') then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.orders
  set status = 'confirmed'
  where id = p_order_id;

  update public.products p
  set status = 'sold'
  where exists (
    select 1 from public.order_items oi
    where oi.order_id = p_order_id
      and oi.product_id = p.id
  );
end;
$$;

create or replace function public.reject_order(p_order_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  if auth.role() <> 'service_role' and not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  select status into v_status
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if v_status not in ('pending_payment', 'awaiting_verification') then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.orders
  set status = 'rejected',
      rejection_reason = p_reason
  where id = p_order_id;

  update public.products p
  set status = 'available'
  where p.status = 'reserved'
    and exists (
      select 1 from public.order_items oi
      where oi.order_id = p_order_id
        and oi.product_id = p.id
    );
end;
$$;

create or replace function public.set_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current text;
begin
  if auth.role() <> 'service_role' and not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  if p_status not in ('shipped', 'completed') then
    raise exception 'INVALID_STATUS';
  end if;

  select status into v_current
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if (p_status = 'shipped' and v_current <> 'confirmed')
     or (p_status = 'completed' and v_current not in ('confirmed', 'shipped')) then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.orders
  set status = p_status
  where id = p_order_id;
end;
$$;

create or replace function public.cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  if auth.role() <> 'service_role' and not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  select status into v_status
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if v_status not in ('pending_payment', 'awaiting_verification') then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.orders
  set status = 'cancelled'
  where id = p_order_id;

  update public.products p
  set status = 'available'
  where p.status = 'reserved'
    and exists (
      select 1 from public.order_items oi
      where oi.order_id = p_order_id
        and oi.product_id = p.id
    );
end;
$$;

-- Restrict RPC execution privileges explicitly
revoke all on function public.release_expired() from public, anon, authenticated;
grant execute on function public.release_expired() to service_role;

revoke all on function public.place_order(text, text, text, text, text, text, text, uuid[]) from public, anon, authenticated;
grant execute on function public.place_order(text, text, text, text, text, text, text, uuid[]) to service_role;

revoke all on function public.submit_receipt(uuid, text, text, timestamptz, numeric) from public, anon, authenticated;
grant execute on function public.submit_receipt(uuid, text, text, timestamptz, numeric) to service_role;

revoke all on function public.confirm_order(uuid) from public, anon;
grant execute on function public.confirm_order(uuid) to authenticated, service_role;

revoke all on function public.reject_order(uuid, text) from public, anon;
grant execute on function public.reject_order(uuid, text) to authenticated, service_role;

revoke all on function public.set_order_status(uuid, text) from public, anon;
grant execute on function public.set_order_status(uuid, text) to authenticated, service_role;

revoke all on function public.cancel_order(uuid) from public, anon;
grant execute on function public.cancel_order(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. Storage Buckets & Policies
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "Admins manage product images" on storage.objects;
create policy "Admins manage product images"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins read receipts bucket" on storage.objects;
create policy "Admins read receipts bucket"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'receipts' and public.is_admin());

-- ---------------------------------------------------------------------------
-- 5. Initial Seed Data
-- ---------------------------------------------------------------------------

insert into public.categories (name, slug)
values
  ('Tops', 'tops'),
  ('Outerwear', 'outerwear'),
  ('Dresses & skirts', 'dresses-skirts'),
  ('Knitwear', 'knitwear'),
  ('Bottoms', 'bottoms'),
  ('Bags & accessories', 'bags-accessories')
on conflict (slug) do nothing;

insert into public.settings (
  bank_name,
  account_name,
  account_number,
  reservation_minutes,
  delivery_fee,
  delivery_enabled,
  pickup_enabled,
  whatsapp_number
)
select null, null, null, 60, 0, true, true, null
where not exists (select 1 from public.settings);

-- Admin Studio uses password-only login via the ADMIN_PASSWORD environment variable
-- and SUPABASE_SERVICE_ROLE_KEY on the server (no Supabase Auth user setup required).

notify pgrst, 'reload schema';
