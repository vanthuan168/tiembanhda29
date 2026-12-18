import { supabase } from '@/lib/supabase';
import type { Expense, Payment } from '@/types/database.types';
import type { ExpenseFormValues } from '@/utils/validators';

export interface PaymentWithOrder extends Payment {
  orders?: {
    id: string;
    order_code: string;
  } | null;
}

export async function getExpenses(): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) throw error;
  return (data ?? []) as Expense[];
}

export async function createExpense(values: ExpenseFormValues): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      category: values.category,
      amount: values.amount,
      expense_date: values.expense_date,
      description: values.description || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as Expense;
}

export async function deleteExpense(id: string): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) throw error;
}

export async function getAllPayments(): Promise<PaymentWithOrder[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*, orders(id, order_code)')
    .order('payment_date', { ascending: false })
    .limit(200);

  if (error) throw error;
  return (data ?? []) as PaymentWithOrder[];
}
