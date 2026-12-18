import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const productSchema = z.object({
  sku: z.string().trim().min(1, 'Vui lòng nhập mã SKU').max(40, 'SKU tối đa 40 ký tự'),
  name: z.string().trim().min(1, 'Vui lòng nhập tên sản phẩm').max(120, 'Tên tối đa 120 ký tự'),
  description: z.string().trim().max(500, 'Mô tả tối đa 500 ký tự').optional().or(z.literal('')),
  unit: z.string().trim().min(1, 'Vui lòng nhập đơn vị tính').max(20, 'Đơn vị tối đa 20 ký tự'),
  selling_price: z.coerce.number().min(0, 'Giá bán không được âm'),
  min_stock: z.coerce.number().int('Phải là số nguyên').min(0, 'Tồn tối thiểu không được âm'),
  is_active: z.boolean(),
});

export type ProductFormValues = z.infer<typeof productSchema>;

export const stockInSchema = z.object({
  product_id: z.string().uuid('Vui lòng chọn sản phẩm'),
  batch_code: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mã lô (VD: NK001)')
    .max(50, 'Mã lô tối đa 50 ký tự'),
  quantity: z.coerce.number().int('Số lượng phải là số nguyên').min(1, 'Số lượng phải lớn hơn 0'),
  purchase_unit_cost: z.coerce.number().min(0, 'Giá mua không được âm'),
  inbound_shipping_cost: z.coerce.number().min(0, 'Phí vận chuyển không được âm'),
  note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự').optional().or(z.literal('')),
});

export type StockInFormValues = z.infer<typeof stockInSchema>;

export const stockOutSchema = z.object({
  product_id: z.string().uuid('Vui lòng chọn sản phẩm'),
  quantity: z.coerce.number().int('Số lượng phải là số nguyên').min(1, 'Số lượng phải lớn hơn 0'),
  note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự').optional().or(z.literal('')),
});

export type StockOutFormValues = z.infer<typeof stockOutSchema>;

export const storeSettingsSchema = z.object({
  store_name: z.string().trim().min(1, 'Vui lòng nhập tên cửa hàng').max(100),
  low_stock_threshold: z.coerce.number().int('Phải là số nguyên').min(0, 'Không được âm'),
});

export type StoreSettingsFormValues = z.infer<typeof storeSettingsSchema>;

export const customerSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên khách hàng').max(120),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  address: z.string().trim().max(300).optional().or(z.literal('')),
  note: z.string().trim().max(500).optional().or(z.literal('')),
});

export type CustomerFormValues = z.infer<typeof customerSchema>;

export const orderItemInputSchema = z.object({
  product_id: z.string().uuid('Chọn sản phẩm'),
  quantity: z.coerce.number().int('Số nguyên').min(1, 'Tối thiểu 1'),
  unit_price: z.coerce.number().min(0, 'Không âm'),
  discount_amount: z.coerce.number().min(0, 'Không âm'),
});

export const createOrderSchema = z.object({
  order_code: z.string().trim().min(1, 'Vui lòng nhập mã đơn').max(50),
  customer_id: z.string().optional().or(z.literal('')),
  channel: z.enum(['facebook', 'zalo', 'offline', 'other']),
  expected_delivery_date: z.string().optional().or(z.literal('')),
  discount_amount: z.coerce.number().min(0, 'Không âm'),
  customer_shipping_fee: z.coerce.number().min(0, 'Không âm'),
  actual_shipping_fee: z.coerce.number().min(0, 'Không âm'),
  other_cost: z.coerce.number().min(0, 'Không âm'),
  note: z.string().trim().max(500).optional().or(z.literal('')),
  items: z.array(orderItemInputSchema).min(1, 'Đơn hàng cần ít nhất 1 sản phẩm'),
});

export type CreateOrderFormValues = z.infer<typeof createOrderSchema>;

export const paymentSchema = z.object({
  amount: z.coerce.number().positive('Số tiền phải lớn hơn 0'),
  payment_method: z.enum(['cash', 'bank_transfer', 'cod', 'other']),
  note: z.string().trim().max(300).optional().or(z.literal('')),
});

export type PaymentFormValues = z.infer<typeof paymentSchema>;

export const expenseSchema = z.object({
  category: z.string().trim().min(1, 'Vui lòng chọn hoặc nhập danh mục').max(80),
  amount: z.coerce.number().positive('Số tiền phải lớn hơn 0'),
  expense_date: z.string().min(1, 'Vui lòng chọn ngày chi'),
  description: z.string().trim().max(300).optional().or(z.literal('')),
});

export type ExpenseFormValues = z.infer<typeof expenseSchema>;
