-- ============================================
-- BÁNH ĐA 29 MANAGER
-- Migration 001: Initial Database Schema
-- PostgreSQL / Supabase
-- ============================================

create extension if not exists pgcrypto;

-- 1. ENUM TYPES
create type public.inventory_transaction_type as enum (
  'stock_in',
  'stock_out',
  'adjustment_in',
  'adjustment_out',
  'return_in'
);

create type public.order_status as enum (
  'pending',
  'confirmed',
  'preparing',
  'shipping',
  'delivered',
  'cancelled',
  'returned'
);

create type public.sales_channel as enum (
  'facebook',
  'zalo',
  'offline',
  'other'
);

create type public.payment_method as enum (
  'cash',
  'bank_transfer',
  'cod',
  'other'
);

-- 2. PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. STORE SETTINGS
create table public.store_settings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  store_name text not null default 'Bánh Đa 29',
  currency text not null default 'VND',
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id)
);

-- 4. PRODUCTS
create table public.products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  sku text not null,
  name text not null,
  description text,
  unit text not null default 'box',
  selling_price numeric(14,2) not null default 0 check (selling_price >= 0),
  min_stock integer not null default 10 check (min_stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, sku)
);

-- 5. INVENTORY BATCHES
-- Each receipt creates one inventory batch.
-- FIFO will consume older batches first.
create table public.inventory_batches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  product_id uuid not null references public.products(id),
  batch_code text not null,
  quantity_received integer not null check (quantity_received > 0),
  quantity_remaining integer not null check (
    quantity_remaining >= 0 and quantity_remaining <= quantity_received
  ),
  purchase_unit_cost numeric(14,2) not null check (purchase_unit_cost >= 0),
  inbound_shipping_cost numeric(14,2) not null default 0 check (inbound_shipping_cost >= 0),
  unit_cost numeric(14,2) not null check (unit_cost >= 0),
  received_at timestamptz not null default now(),
  note text,
  created_at timestamptz not null default now(),
  unique(owner_id, batch_code)
);

-- 6. INVENTORY TRANSACTIONS
-- Immutable stock movement history.
-- quantity_delta > 0: stock in
-- quantity_delta < 0: stock out
create table public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  product_id uuid not null references public.products(id),
  batch_id uuid references public.inventory_batches(id),
  transaction_type public.inventory_transaction_type not null,
  quantity_delta integer not null check (quantity_delta <> 0),
  unit_cost numeric(14,2) not null default 0,
  reference_type text,
  reference_id uuid,
  note text,
  created_at timestamptz not null default now()
);

-- 7. CUSTOMERS
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  name text not null,
  phone text,
  address text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_customers_phone on public.customers(owner_id, phone);

-- 8. ORDERS
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  order_code text not null,
  customer_id uuid references public.customers(id),
  channel public.sales_channel not null default 'other',
  status public.order_status not null default 'pending',
  order_date timestamptz not null default now(),
  expected_delivery_date date,
  subtotal numeric(14,2) not null default 0,
  discount_amount numeric(14,2) not null default 0,
  customer_shipping_fee numeric(14,2) not null default 0,
  actual_shipping_fee numeric(14,2) not null default 0,
  other_cost numeric(14,2) not null default 0,
  total_amount numeric(14,2) not null default 0,
  note text,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, order_code),
  check (
    subtotal >= 0
    and discount_amount >= 0
    and customer_shipping_fee >= 0
    and actual_shipping_fee >= 0
    and other_cost >= 0
    and total_amount >= 0
  )
);

-- 9. ORDER ITEMS
-- Store unit_cost snapshot when the order is dispatched.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  order_id uuid not null references public.orders(id),
  product_id uuid not null references public.products(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  unit_cost numeric(14,2),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  line_total numeric(14,2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);

-- 10. PAYMENTS
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  order_id uuid not null references public.orders(id),
  amount numeric(14,2) not null check (amount > 0),
  payment_method public.payment_method not null,
  payment_date timestamptz not null default now(),
  note text,
  created_at timestamptz not null default now()
);

-- 11. ORDER STATUS HISTORY
create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  order_id uuid not null references public.orders(id),
  old_status public.order_status,
  new_status public.order_status not null,
  note text,
  created_at timestamptz not null default now()
);

-- 12. EXPENSES
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  category text not null,
  amount numeric(14,2) not null check (amount > 0),
  expense_date date not null default current_date,
  description text,
  created_at timestamptz not null default now()
);

-- 13. INDEXES
create index idx_batches_product on public.inventory_batches(product_id, received_at);
create index idx_inventory_product on public.inventory_transactions(product_id, created_at);
create index idx_orders_date on public.orders(owner_id, order_date desc);
create index idx_orders_status on public.orders(owner_id, status);
create index idx_order_items_order on public.order_items(order_id);
create index idx_payments_order on public.payments(order_id);
create index idx_expenses_date on public.expenses(owner_id, expense_date);
