import { supabase } from '@/lib/supabase';
import type { Customer, Order } from '@/types/database.types';
import type { CustomerFormValues } from '@/utils/validators';

export async function getCustomers(): Promise<Customer[]> {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Customer[];
}

export async function getCustomerById(id: string): Promise<Customer> {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Customer;
}

export async function getCustomerOrders(customerId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('customer_id', customerId)
    .order('order_date', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Order[];
}

export async function createCustomer(values: CustomerFormValues): Promise<Customer> {
  const { data, error } = await supabase
    .from('customers')
    .insert({
      name: values.name,
      phone: values.phone || null,
      address: values.address || null,
      note: values.note || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as Customer;
}

export async function updateCustomer(id: string, values: CustomerFormValues): Promise<Customer> {
  const { data, error } = await supabase
    .from('customers')
    .update({
      name: values.name,
      phone: values.phone || null,
      address: values.address || null,
      note: values.note || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data as Customer;
}
