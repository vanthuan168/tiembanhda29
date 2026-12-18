-- ============================================
-- MIGRATION 007: SAFE DELETE ORDER RPC
-- ============================================

-- Rules:
-- - Only allow hard-delete when order is 'pending' or 'cancelled'
-- - Block delete if order already has payments or inventory transactions
-- - Delete child records (order_status_history, order_items) then orders atomically
create or replace function public.delete_order(
  p_order_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_order public.orders%rowtype;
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

  if v_order.status not in ('pending', 'cancelled') then
    raise exception 'Chỉ được xóa đơn ở trạng thái Chờ xác nhận hoặc Đã hủy';
  end if;

  if exists (
    select 1
    from public.payments
    where order_id = v_order.id
      and owner_id = v_owner_id
  ) then
    raise exception 'Không thể xóa đơn đã có lịch sử thanh toán';
  end if;

  if exists (
    select 1
    from public.inventory_transactions
    where reference_id = v_order.id
      and owner_id = v_owner_id
      and reference_type in ('order', 'order_return')
  ) then
    raise exception 'Không thể xóa đơn đã phát sinh giao dịch kho';
  end if;

  delete from public.order_status_history
  where order_id = v_order.id
    and owner_id = v_owner_id;

  delete from public.order_items
  where order_id = v_order.id
    and owner_id = v_owner_id;

  delete from public.orders
  where id = v_order.id
    and owner_id = v_owner_id;
end;
$$;

revoke all on function public.delete_order(uuid) from public;
grant execute on function public.delete_order(uuid) to authenticated;
