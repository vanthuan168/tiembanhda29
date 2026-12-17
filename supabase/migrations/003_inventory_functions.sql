-- ============================================
-- MIGRATION 003: INVENTORY RPC FUNCTIONS & VIEW
-- ============================================

-- 1. RECEIVE STOCK
-- Atomic operation: Create batch + create stock transaction.
create or replace function public.receive_stock(
  p_product_id uuid,
  p_batch_code text,
  p_quantity integer,
  p_purchase_unit_cost numeric,
  p_inbound_shipping_cost numeric default 0,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_batch_id uuid;
  v_unit_cost numeric(14,2);
begin
  if v_owner_id is null or not public.current_user_owns(v_owner_id) then
    raise exception 'Unauthorized';
  end if;

  if p_quantity <= 0 then
    raise exception 'Quantity must be positive';
  end if;

  if p_purchase_unit_cost < 0 or p_inbound_shipping_cost < 0 then
    raise exception 'Invalid cost';
  end if;

  if not exists (
    select 1
    from public.products
    where id = p_product_id
      and owner_id = v_owner_id
      and is_active = true
  ) then
    raise exception 'Product not found or inactive';
  end if;

  v_unit_cost := round(
    p_purchase_unit_cost + p_inbound_shipping_cost / p_quantity,
    2
  );

  insert into public.inventory_batches (
    owner_id,
    product_id,
    batch_code,
    quantity_received,
    quantity_remaining,
    purchase_unit_cost,
    inbound_shipping_cost,
    unit_cost,
    note
  )
  values (
    v_owner_id,
    p_product_id,
    p_batch_code,
    p_quantity,
    p_quantity,
    p_purchase_unit_cost,
    p_inbound_shipping_cost,
    v_unit_cost,
    p_note
  )
  returning id into v_batch_id;

  insert into public.inventory_transactions (
    owner_id,
    product_id,
    batch_id,
    transaction_type,
    quantity_delta,
    unit_cost,
    reference_type,
    reference_id,
    note
  )
  values (
    v_owner_id,
    p_product_id,
    v_batch_id,
    'stock_in',
    p_quantity,
    v_unit_cost,
    'purchase',
    v_batch_id,
    p_note
  );

  return v_batch_id;
end;
$$;

-- 2. ISSUE STOCK USING FIFO
-- Consume the oldest available batches first.
-- Returns total cost of issued inventory.
create or replace function public.issue_stock(
  p_product_id uuid,
  p_quantity integer,
  p_reference_type text default 'manual',
  p_reference_id uuid default null,
  p_note text default null
)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_batch record;
  v_remaining integer := p_quantity;
  v_take integer;
  v_total_cost numeric(14,2) := 0;
begin
  if v_owner_id is null or not public.current_user_owns(v_owner_id) then
    raise exception 'Unauthorized';
  end if;

  if p_quantity <= 0 then
    raise exception 'Quantity must be positive';
  end if;

  -- Lock product to serialize concurrent stock operations.
  perform 1
  from public.products
  where id = p_product_id
    and owner_id = v_owner_id
  for update;

  if not found then
    raise exception 'Product not found';
  end if;

  for v_batch in
    select *
    from public.inventory_batches
    where product_id = p_product_id
      and owner_id = v_owner_id
      and quantity_remaining > 0
    order by received_at asc, id asc
    for update
  loop
    exit when v_remaining <= 0;

    v_take := least(v_remaining, v_batch.quantity_remaining);

    update public.inventory_batches
    set quantity_remaining = quantity_remaining - v_take
    where id = v_batch.id;

    insert into public.inventory_transactions (
      owner_id,
      product_id,
      batch_id,
      transaction_type,
      quantity_delta,
      unit_cost,
      reference_type,
      reference_id,
      note
    )
    values (
      v_owner_id,
      p_product_id,
      v_batch.id,
      'stock_out',
      -v_take,
      v_batch.unit_cost,
      p_reference_type,
      p_reference_id,
      p_note
    );

    v_total_cost := v_total_cost + (v_take * v_batch.unit_cost);
    v_remaining := v_remaining - v_take;
  end loop;

  if v_remaining > 0 then
    raise exception 'Insufficient stock. Missing % boxes', v_remaining;
  end if;

  return v_total_cost;
end;
$$;

-- Only authenticated users can execute these RPCs.
revoke all on function public.receive_stock(
  uuid, text, integer, numeric, numeric, text
) from public;

revoke all on function public.issue_stock(
  uuid, integer, text, uuid, text
) from public;

grant execute on function public.receive_stock(
  uuid, text, integer, numeric, numeric, text
) to authenticated;

grant execute on function public.issue_stock(
  uuid, integer, text, uuid, text
) to authenticated;

-- 3. INVENTORY SUMMARY VIEW
create or replace view public.inventory_summary
with (security_invoker = true) as
select
  p.id as product_id,
  p.owner_id,
  p.sku,
  p.name,
  p.unit,
  p.selling_price,
  p.min_stock,
  coalesce(sum(b.quantity_remaining), 0)::bigint as stock_quantity,
  coalesce(
    sum(b.quantity_remaining * b.unit_cost) / nullif(sum(b.quantity_remaining), 0),
    0
  )::numeric(14,2) as average_unit_cost
from public.products p
left join public.inventory_batches b
  on b.product_id = p.id
  and b.owner_id = p.owner_id
group by
  p.id,
  p.owner_id,
  p.sku,
  p.name,
  p.unit,
  p.selling_price,
  p.min_stock;

grant select on public.inventory_summary to authenticated;
