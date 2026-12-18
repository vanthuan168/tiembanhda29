import { supabase } from '@/lib/supabase';
import type { Order, OrderStatus } from '@/types/database.types';
import type { CreateOrderFormValues, PaymentFormValues } from '@/utils/validators';

export async function getOrders(status?: OrderStatus | 'all'): Promise<Order[]> {
  let query = supabase
    .from('orders')
    .select('*, customers(id, name, phone, address), payments(id, amount)')
    .order('order_date', { ascending: false })
    .limit(200);

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Order[];
}

export async function getOrderById(id: string): Promise<Order> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      '*, customers(id, name, phone, address), order_items(*, products(sku, name, unit)), payments(*), order_status_history(*)',
    )
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Order;
}

export async function createOrderRpc(values: CreateOrderFormValues): Promise<string> {
  const { data, error } = await supabase.rpc('create_order', {
    p_order_code: values.order_code.trim().toUpperCase(),
    p_customer_id: values.customer_id || null,
    p_channel: values.channel,
    p_expected_delivery_date: values.expected_delivery_date || null,
    p_discount_amount: values.discount_amount,
    p_customer_shipping_fee: values.customer_shipping_fee,
    p_actual_shipping_fee: values.actual_shipping_fee,
    p_other_cost: values.other_cost,
    p_note: values.note || null,
    p_items: values.items.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      discount_amount: item.discount_amount ?? 0,
    })),
  });

  if (error) throw error;
  return data as string;
}

export async function transitionOrderStatusRpc(
  orderId: string,
  newStatus: OrderStatus,
  note?: string,
): Promise<void> {
  const { error } = await supabase.rpc('transition_order_status', {
    p_order_id: orderId,
    p_new_status: newStatus,
    p_note: note || null,
  });

  if (error) throw error;
}

export async function recordPaymentRpc(
  orderId: string,
  values: PaymentFormValues,
): Promise<string> {
  const { data, error } = await supabase.rpc('record_payment', {
    p_order_id: orderId,
    p_amount: values.amount,
    p_payment_method: values.payment_method,
    p_note: values.note || null,
  });

  if (error) throw error;
  return data as string;
}

export async function updateOrderRpc(
  orderId: string,
  values: CreateOrderFormValues,
  isPostDispatch: boolean,
): Promise<void> {
  const { error } = await supabase.rpc('update_order', {
    p_order_id: orderId,
    p_customer_id: isPostDispatch ? null : values.customer_id || null,
    p_channel: isPostDispatch ? null : values.channel,
    p_expected_delivery_date: isPostDispatch ? null : values.expected_delivery_date || null,
    p_discount_amount: isPostDispatch ? 0 : values.discount_amount,
    p_customer_shipping_fee: isPostDispatch ? 0 : values.customer_shipping_fee,
    p_actual_shipping_fee: values.actual_shipping_fee,
    p_other_cost: values.other_cost,
    p_note: values.note || null,
    p_items: isPostDispatch
      ? null
      : values.items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_amount: item.discount_amount ?? 0,
        })),
  });

  if (error) throw error;
}

export async function deleteOrderRpc(orderId: string): Promise<void> {
  const { error } = await supabase.rpc('delete_order', {
    p_order_id: orderId,
  });

  if (error) throw error;
}
