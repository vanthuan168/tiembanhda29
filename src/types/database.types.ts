export type InventoryTransactionType =
  | 'stock_in'
  | 'stock_out'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'return_in';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'shipping'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type SalesChannel = 'facebook' | 'zalo' | 'offline' | 'other';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'cod' | 'other';

export interface Profile {
  id: string;
  full_name: string | null;
  role: 'admin';
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  id: string;
  owner_id: string;
  store_name: string;
  currency: string;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  owner_id: string;
  sku: string;
  name: string;
  description: string | null;
  unit: string;
  selling_price: number;
  min_stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InventoryBatch {
  id: string;
  owner_id: string;
  product_id: string;
  batch_code: string;
  quantity_received: number;
  quantity_remaining: number;
  purchase_unit_cost: number;
  inbound_shipping_cost: number;
  unit_cost: number;
  received_at: string;
  note: string | null;
  created_at: string;
  products?: {
    sku: string;
    name: string;
    unit: string;
  } | null;
}

export interface InventoryTransaction {
  id: string;
  owner_id: string;
  product_id: string;
  batch_id: string | null;
  transaction_type: InventoryTransactionType;
  quantity_delta: number;
  unit_cost: number;
  reference_type: string | null;
  reference_id: string | null;
  note: string | null;
  created_at: string;
  products?: {
    sku: string;
    name: string;
    unit: string;
  } | null;
  inventory_batches?: {
    batch_code: string;
  } | null;
}

export interface InventorySummary {
  product_id: string;
  owner_id: string;
  sku: string;
  name: string;
  unit: string;
  selling_price: number;
  min_stock: number;
  stock_quantity: number;
  average_unit_cost: number;
}

export interface Customer {
  id: string;
  owner_id: string;
  name: string;
  phone: string | null;
  address: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  owner_id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  unit_cost: number | null;
  discount_amount: number;
  line_total: number;
  created_at: string;
  products?: {
    sku: string;
    name: string;
    unit: string;
  } | null;
}

export interface Payment {
  id: string;
  owner_id: string;
  order_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_date: string;
  note: string | null;
  created_at: string;
}

export interface OrderStatusHistory {
  id: string;
  owner_id: string;
  order_id: string;
  old_status: OrderStatus | null;
  new_status: OrderStatus;
  note: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  owner_id: string;
  order_code: string;
  customer_id: string | null;
  channel: SalesChannel;
  status: OrderStatus;
  order_date: string;
  expected_delivery_date: string | null;
  subtotal: number;
  discount_amount: number;
  customer_shipping_fee: number;
  actual_shipping_fee: number;
  other_cost: number;
  total_amount: number;
  note: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  customers?: {
    id: string;
    name: string;
    phone: string | null;
    address: string | null;
  } | null;
  order_items?: OrderItem[];
  payments?: Payment[];
  order_status_history?: OrderStatusHistory[];
}

export interface Expense {
  id: string;
  owner_id: string;
  category: string;
  amount: number;
  expense_date: string;
  description: string | null;
  created_at: string;
}
