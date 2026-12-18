-- ============================================
-- MIGRATION 006: AUTO RESTORE FIFO STOCK ON ORDER RETURN
-- ============================================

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
  v_tx record;
  v_item_cost numeric(14,2);
  v_return_qty integer;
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

  -- 1. Dispatch FIFO stock when moving to shipping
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

  -- 2. Restore stock back to the exact original batches when moving to returned
  if p_new_status = 'returned' then
    for v_tx in
      select *
      from public.inventory_transactions
      where owner_id = v_owner_id
        and reference_type = 'order'
        and reference_id = v_order.id
        and transaction_type = 'stock_out'
      order by created_at asc, id asc
    loop
      v_return_qty := abs(v_tx.quantity_delta);

      if v_tx.batch_id is not null then
        update public.inventory_batches
        set quantity_remaining = least(quantity_received, quantity_remaining + v_return_qty)
        where id = v_tx.batch_id
          and owner_id = v_owner_id;
      end if;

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
        v_tx.product_id,
        v_tx.batch_id,
        'return_in',
        v_return_qty,
        v_tx.unit_cost,
        'order_return',
        v_order.id,
        'Hoàn hàng từ đơn ' || v_order.order_code
      );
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
