-- ============================================
-- MIGRATION 005: UPDATE ORDER RPC
-- ============================================

-- Rules:
-- - pending / confirmed / preparing: full edit (customer, channel, items, fees, note)
-- - shipping / delivered: only actual_shipping_fee, other_cost, note (items & FIFO cost locked)
-- - cancelled / returned: editing blocked
create or replace function public.update_order(
  p_order_id uuid,
  p_customer_id uuid default null,
  p_channel public.sales_channel default null,
  p_expected_delivery_date date default null,
  p_discount_amount numeric default 0,
  p_customer_shipping_fee numeric default 0,
  p_actual_shipping_fee numeric default 0,
  p_other_cost numeric default 0,
  p_note text default null,
  p_items jsonb default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_order public.orders%rowtype;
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

  select *
  into v_order
  from public.orders
  where id = p_order_id
    and owner_id = v_owner_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_order.status in ('cancelled', 'returned') then
    raise exception 'Cannot edit a cancelled or returned order';
  end if;

  if p_actual_shipping_fee < 0 or p_other_cost < 0 then
    raise exception 'Costs cannot be negative';
  end if;

  -- Post-dispatch: only allow updating actual shipping fee, other cost, and note
  if v_order.status in ('shipping', 'delivered') then
    update public.orders
    set
      actual_shipping_fee = p_actual_shipping_fee,
      other_cost = p_other_cost,
      note = p_note,
      updated_at = now()
    where id = v_order.id;
    return;
  end if;

  -- Pre-dispatch: full edit
  if p_discount_amount < 0 or p_customer_shipping_fee < 0 then
    raise exception 'Amounts cannot be negative';
  end if;

  if p_customer_id is not null and not exists (
    select 1
    from public.customers
    where id = p_customer_id
      and owner_id = v_owner_id
  ) then
    raise exception 'Customer not found';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item';
  end if;

  delete from public.order_items
  where order_id = v_order.id
    and owner_id = v_owner_id;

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
      v_order.id,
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
    customer_id = p_customer_id,
    channel = coalesce(p_channel, v_order.channel),
    expected_delivery_date = p_expected_delivery_date,
    discount_amount = p_discount_amount,
    customer_shipping_fee = p_customer_shipping_fee,
    actual_shipping_fee = p_actual_shipping_fee,
    other_cost = p_other_cost,
    subtotal = v_subtotal,
    total_amount = v_total_amount,
    note = p_note,
    updated_at = now()
  where id = v_order.id;
end;
$$;

revoke all on function public.update_order(
  uuid, uuid, public.sales_channel, date, numeric, numeric, numeric, numeric, text, jsonb
) from public;

grant execute on function public.update_order(
  uuid, uuid, public.sales_channel, date, numeric, numeric, numeric, numeric, text, jsonb
) to authenticated;
