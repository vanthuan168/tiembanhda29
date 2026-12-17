import { supabase } from '@/lib/supabase';
import type {
  InventoryBatch,
  InventorySummary,
  InventoryTransaction,
} from '@/types/database.types';
import type { StockInFormValues, StockOutFormValues } from '@/utils/validators';

export async function getInventorySummary(): Promise<InventorySummary[]> {
  const { data, error } = await supabase
    .from('inventory_summary')
    .select('*')
    .order('sku', { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as InventorySummary[];
}

export async function getActiveBatches(): Promise<InventoryBatch[]> {
  const { data, error } = await supabase
    .from('inventory_batches')
    .select('*, products(sku, name, unit)')
    .gt('quantity_remaining', 0)
    .order('received_at', { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as InventoryBatch[];
}

export async function getInventoryTransactions(productId?: string): Promise<InventoryTransaction[]> {
  let query = supabase
    .from('inventory_transactions')
    .select('*, products(sku, name, unit), inventory_batches(batch_code)')
    .order('created_at', { ascending: false })
    .limit(200);

  if (productId) {
    query = query.eq('product_id', productId);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data ?? []) as InventoryTransaction[];
}

export async function receiveStockRpc(values: StockInFormValues): Promise<string> {
  const { data, error } = await supabase.rpc('receive_stock', {
    p_product_id: values.product_id,
    p_batch_code: values.batch_code.trim().toUpperCase(),
    p_quantity: values.quantity,
    p_purchase_unit_cost: values.purchase_unit_cost,
    p_inbound_shipping_cost: values.inbound_shipping_cost,
    p_note: values.note || null,
  });

  if (error) {
    throw error;
  }

  return data as string;
}

export async function issueStockRpc(values: StockOutFormValues): Promise<number> {
  const { data, error } = await supabase.rpc('issue_stock', {
    p_product_id: values.product_id,
    p_quantity: values.quantity,
    p_reference_type: 'manual',
    p_reference_id: null,
    p_note: values.note || null,
  });

  if (error) {
    throw error;
  }

  return Number(data ?? 0);
}
