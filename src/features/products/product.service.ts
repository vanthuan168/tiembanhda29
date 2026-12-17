import { supabase } from '@/lib/supabase';
import type { Product } from '@/types/database.types';
import type { ProductFormValues } from '@/utils/validators';

export async function getProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as Product[];
}

export async function createProduct(values: ProductFormValues): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .insert({
      sku: values.sku.toUpperCase(),
      name: values.name,
      description: values.description || null,
      unit: values.unit,
      selling_price: values.selling_price,
      min_stock: values.min_stock,
      is_active: values.is_active,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Product;
}

export async function updateProduct(id: string, values: ProductFormValues): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .update({
      sku: values.sku.toUpperCase(),
      name: values.name,
      description: values.description || null,
      unit: values.unit,
      selling_price: values.selling_price,
      min_stock: values.min_stock,
      is_active: values.is_active,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Product;
}

export async function toggleProductStatus(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({
      is_active: isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) {
    throw error;
  }
}
