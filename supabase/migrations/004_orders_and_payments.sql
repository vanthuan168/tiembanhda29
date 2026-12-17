-- ============================================
-- MIGRATION 004: ORDERS, FIFO DISPATCH, PAYMENTS & RESERVATION
-- ============================================

-- 1. CREATE ORDER RPC
-- Atomic operation: validate ownership, insert order + items + initial status history.
create or replace function public.create_order(
  p_order_code text,
  p_customer_id uuid default null,
  p_channel public.sales_channel default 'other',
  p_expected_delivery_date date default null,
  p_discount_amount numeric default 0,
  p_customer_shipping_fee numeric default 0,
  p_actual_shipping_fee numeric default 0,
  p_other_cost numeric default 0,
  p_note text default null,
  p_items jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_order_id uuid;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_unit_price numeric(14,2);
  v_item_discount numeric(14,2);
  v_line_total numeric(14,2);
  v_subtotal numeric(14,2) := 0;
  v_total_amount numeric(14,2);
begin
  if v_owner_id is null or not public.current_user_owns(v_owner_id) then
    raise exception 'Unauthorized';
  end if;

  if p_order_code is null or length(trim(p_order_code)) = 0 then
    raise exception 'Order code is required';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item';
  end if;

  if p_customer_id is not null and not exists (
    select 1
    from public.customers
    where id = p_customer_id
      and owner_id = v_owner_id
  ) then
    raise exception 'Customer not found';
  end if;

  if p_discount_amount < 0
    or p_customer_shipping_fee < 0
    or p_actual_shipping_fee < 0
    or p_other_cost < 0 then
    raise exception 'Amounts cannot be negative';
  end if;

  insert into public.orders (
    owner_id,
    order_code,
    customer_id,
    channel,
    status,
    expected_delivery_date,
    discount_amount,
    customer_shipping_fee,
    actual_shipping_fee,
    other_cost,
    note
  )
  values (
    v_owner_id,
    upper(trim(p_order_code)),
    p_customer_id,
    p_channel,
    'pending',
    p_expected_delivery_date,
    p_discount_amount,
    p_customer_shipping_fee,
    p_actual_shipping_fee,
    p_other_cost,
    p_note
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;
    v_unit_price := (v_item ->> 'unit_price')::numeric(14,2);
    v_item_discount := coalesce((v_item ->> 'discount_amount')::numeric(14,2), 0);

    if v_quantity <= 0 or v_unit_price < 0 or v_item_discount < 0 then
      raise exception 'Invalid item quantity or price';
    end if;

    if not exists (
      select 1
      from public.products
      where id = v_product_id
        and owner_id = v_owner_id
        and is_active = true
    ) then
      raise exception 'Product not found or inactive';
    end if;

    v_line_total := greatest((v_quantity * v_unit_price) - v_item_discount, 0);
    v_subtotal := v_subtotal + v_line_total;

    insert into public.order_items (
      owner_id,
      order_id,
      product_id,
      quantity,
      unit_price,
      discount_amount,
      line_total
    )
    values (
      v_owner_id,
      v_order_id,
      v_product_id,
      v_quantity,
      v_unit_price,
      v_item_discount,
      v_line_total
    );
  end loop;

  v_total_amount := greatest(v_subtotal - p_discount_amount + p_customer_shipping_fee, 0);

  update public.orders
  set
    subtotal = v_subtotal,
    total_amount = v_total_amount,
    updated_at = now()
  where id = v_order_id;

  insert into public.order_status_history (
    owner_id,
    order_id,
    old_status,
    new_status,
    note
  )
  values (
    v_owner_id,
    v_order_id,
    null,
    'pending',
    'Tạo đơn hàng mới'
  );

  return v_order_id;
end;
$$;

-- 2. TRANSITION ORDER STATUS RPC
-- Enforces valid state transitions and triggers FIFO stock issue when moving to 'shipping'.
create or replace function public.transition_order_status(
  p_order_id uuid,
  p_new_status public.order_status,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_order public.orders%rowtype;
  v_item record;
  v_item_cost numeric(14,2);
  v_valid boolean := false;
begin
  if v_owner_id is null or not public.current_user_owns(v_owner_id) then
    raise exception 'Unauthorized';
  end if;

  select *
  into v_order
  from public.orders
  where id = p_order_id
    and owner_id = v_owner_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_order.status = p_new_status then
    raise exception 'Order is already in status %', p_new_status;
  end if;

  -- Allowed transitions
  v_valid := case v_order.status
    when 'pending' then p_new_status in ('confirmed', 'cancelled')
    when 'confirmed' then p_new_status in ('preparing', 'shipping', 'cancelled')
    when 'preparing' then p_new_status in ('shipping', 'cancelled')
    when 'shipping' then p_new_status in ('delivered', 'returned')
    when 'delivered' then p_new_status in ('returned')
    else false
  end;

  if not v_valid then
    raise exception 'Invalid status transition from % to %', v_order.status, p_new_status;
  end if;

  -- Dispatch FIFO stock when moving to shipping (happens only once per order)
  if p_new_status = 'shipping' then
    for v_item in
      select *
      from public.order_items
      where order_id = v_order.id
        and owner_id = v_owner_id
      order by created_at asc, id asc
    loop
      v_item_cost := public.issue_stock(
        v_item.product_id,
        v_item.quantity,
        'order',
        v_order.id,
        'Xuất kho cho đơn ' || v_order.order_code
      );

      update public.order_items
      set unit_cost = round(v_item_cost / v_item.quantity, 2)
      where id = v_item.id;
    end loop;
  end if;

  update public.orders
  set
    status = p_new_status,
    delivered_at = case when p_new_status = 'delivered' then now() else delivered_at end,
    cancelled_at = case when p_new_status = 'cancelled' then now() else cancelled_at end,
    updated_at = now()
  where id = v_order.id;

  insert into public.order_status_history (
    owner_id,
    order_id,
    old_status,
    new_status,
    note
  )
  values (
    v_owner_id,
    v_order.id,
    v_order.status,
    p_new_status,
    p_note
  );
end;
$$;

-- 3. RECORD PAYMENT RPC
create or replace function public.record_payment(
  p_order_id uuid,
  p_amount numeric,
  p_payment_method public.payment_method,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_order public.orders%rowtype;
  v_payment_id uuid;
begin
  if v_owner_id is null or not public.current_user_owns(v_owner_id) then
    raise exception 'Unauthorized';
  end if;

  if p_amount <= 0 then
    raise exception 'Payment amount must be positive';
  end if;

  select *
  into v_order
  from public.orders
  where id = p_order_id
    and owner_id = v_owner_id;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_order.status = 'cancelled' then
    raise exception 'Cannot record payment for a cancelled order';
  end if;

  insert into public.payments (
    owner_id,
    order_id,
    amount,
    payment_method,
    note
  )
  values (
    v_owner_id,
    p_order_id,
    p_amount,
    p_payment_method,
    p_note
  )
  returning id into v_payment_id;

  return v_payment_id;
end;
$$;

-- Grants for RPCs
revoke all on function public.create_order(
  text, uuid, public.sales_channel, date, numeric, numeric, numeric, numeric, text, jsonb
) from public;
grant execute on function public.create_order(
  text, uuid, public.sales_channel, date, numeric, numeric, numeric, numeric, text, jsonb
) to authenticated;

revoke all on function public.transition_order_status(
  uuid, public.order_status, text
) from public;
grant execute on function public.transition_order_status(
  uuid, public.order_status, text
) to authenticated;

revoke all on function public.record_payment(
  uuid, numeric, public.payment_method, text
) from public;
grant execute on function public.record_payment(
  uuid, numeric, public.payment_method, text
) to authenticated;

-- 4. INVENTORY AVAILABILITY VIEW (includes reservation for confirmed & preparing orders)
create or replace view public.inventory_availability
with (security_invoker = true) as
with reserved as (
  select
    oi.product_id,
    oi.owner_id,
    coalesce(sum(oi.quantity), 0)::bigint as reserved_quantity
  from public.order_items oi
  join public.orders o on o.id = oi.order_id and o.owner_id = oi.owner_id
  where o.status in ('confirmed', 'preparing')
  group by oi.product_id, oi.owner_id
)
select
  s.product_id,
  s.owner_id,
  s.sku,
  s.name,
  s.unit,
  s.selling_price,
  s.min_stock,
  s.stock_quantity,
  coalesce(r.reserved_quantity, 0)::bigint as reserved_quantity,
  greatest(s.stock_quantity - coalesce(r.reserved_quantity, 0), 0)::bigint as available_quantity,
  s.average_unit_cost
from public.inventory_summary s
left join reserved r
  on r.product_id = s.product_id
  and r.owner_id = s.owner_id;

grant select on public.inventory_availability to authenticated;
