-- ============================================
-- MIGRATION 002: ROW LEVEL SECURITY
-- ============================================

-- Helper function to avoid recursive RLS checks.
create or replace function public.current_user_owns(
  target_owner_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    target_owner_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'admin'
    );
$$;

revoke all on function public.current_user_owns(uuid) from public;
grant execute on function public.current_user_owns(uuid) to authenticated;

-- Enable RLS on all tables.
alter table public.profiles enable row level security;
alter table public.store_settings enable row level security;
alter table public.products enable row level security;
alter table public.inventory_batches enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.order_status_history enable row level security;
alter table public.expenses enable row level security;

-- PROFILES
create policy "Users read own profile"
on public.profiles
for select
to authenticated
using (id = (select auth.uid()));

-- The admin role is assigned by a trusted administrator,
-- not by a public signup request.

-- OWNER-BASED POLICIES
create policy "Owner manages store settings"
on public.store_settings
for all
to authenticated
using (public.current_user_owns(owner_id))
with check (public.current_user_owns(owner_id));

create policy "Owner manages products"
on public.products
for all
to authenticated
using (public.current_user_owns(owner_id))
with check (public.current_user_owns(owner_id));

-- Inventory batches are read-only from the client; mutations happen via RPCs.
create policy "Owner reads batches"
on public.inventory_batches
for select
to authenticated
using (public.current_user_owns(owner_id));

-- Inventory transactions are immutable and read-only from the client.
create policy "Owner reads inventory history"
on public.inventory_transactions
for select
to authenticated
using (public.current_user_owns(owner_id));

create policy "Owner manages customers"
on public.customers
for all
to authenticated
using (public.current_user_owns(owner_id))
with check (public.current_user_owns(owner_id));

create policy "Owner manages orders"
on public.orders
for all
to authenticated
using (public.current_user_owns(owner_id))
with check (public.current_user_owns(owner_id));

create policy "Owner manages order items"
on public.order_items
for all
to authenticated
using (public.current_user_owns(owner_id))
with check (public.current_user_owns(owner_id));

create policy "Owner reads payments"
on public.payments
for select
to authenticated
using (public.current_user_owns(owner_id));

create policy "Owner reads order history"
on public.order_status_history
for select
to authenticated
using (public.current_user_owns(owner_id));

create policy "Owner manages expenses"
on public.expenses
for all
to authenticated
using (public.current_user_owns(owner_id))
with check (public.current_user_owns(owner_id));
