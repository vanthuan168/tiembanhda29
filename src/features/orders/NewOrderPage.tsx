import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2, Plus, Trash2, UserPlus } from 'lucide-react';
import { createCustomer, getCustomers } from '@/features/customers/customer.service';
import { CustomerForm } from '@/features/customers/CustomerForm';
import { getProducts } from '@/features/products/product.service';
import { createOrderRpc } from '@/features/orders/order.service';
import {
  createOrderSchema,
  type CreateOrderFormValues,
  type CustomerFormValues,
} from '@/utils/validators';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';

function generateOrderCode() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `DH${now.getFullYear().toString().slice(-2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function getErrMessage(err: unknown, fallback: string) {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message;
  }
  return fallback;
}

export function NewOrderPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [customerError, setCustomerError] = useState<string | null>(null);

  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: getCustomers,
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  });

  const activeProducts = products.filter((p) => p.is_active);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateOrderFormValues>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      order_code: generateOrderCode(),
      customer_id: '',
      channel: 'facebook',
      expected_delivery_date: '',
      discount_amount: 0,
      customer_shipping_fee: 0,
      actual_shipping_fee: 0,
      other_cost: 0,
      note: '',
      items: [{ product_id: '', quantity: 1, unit_price: 0, discount_amount: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const watchedItems = watch('items');
  const discountAmount = Number(watch('discount_amount')) || 0;
  const customerShippingFee = Number(watch('customer_shipping_fee')) || 0;

  const subtotal = watchedItems.reduce((sum, item) => {
    const line = Math.max(
      (Number(item.quantity) || 0) * (Number(item.unit_price) || 0) -
        (Number(item.discount_amount) || 0),
      0,
    );
    return sum + line;
  }, 0);

  const totalAmount = Math.max(subtotal - discountAmount + customerShippingFee, 0);

  const mutation = useMutation({
    mutationFn: createOrderRpc,
    onSuccess: (orderId) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate(`/orders/${orderId}`);
    },
    onError: (err) => {
      setServerError(getErrMessage(err, 'Không thể tạo đơn hàng'));
    },
  });

  const createCustomerMutation = useMutation({
    mutationFn: (values: CustomerFormValues) => createCustomer(values),
    onSuccess: (newCustomer) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setValue('customer_id', newCustomer.id);
      setCustomerError(null);
      setCustomerModalOpen(false);
    },
    onError: (err) => {
      setCustomerError(err instanceof Error ? err.message : 'Không thể tạo khách hàng');
    },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/orders"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Tạo đơn hàng mới</h1>
          <p className="text-sm text-text-muted">
            Đơn mới sẽ ở trạng thái <strong>Chờ xác nhận</strong>. Tồn kho chỉ bị trừ FIFO khi
            chuyển sang <strong>Đang giao hàng</strong>.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit((values) => {
          setServerError(null);
          mutation.mutate(values);
        })}
        className="space-y-6"
      >
        {serverError && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
            {serverError}
          </div>
        )}

        <div className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-text">Mã đơn *</label>
            <input
              type="text"
              {...register('order_code')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm uppercase outline-none focus:border-primary"
            />
            {errors.order_code && (
              <p className="mt-1 text-xs text-danger">{errors.order_code.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-text">Khách hàng</label>
              <button
                type="button"
                onClick={() => {
                  setCustomerError(null);
                  setCustomerModalOpen(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Khách mới</span>
              </button>
            </div>
            <select
              {...register('customer_id')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="">-- Khách lẻ --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.phone ? `(${c.phone})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Kênh bán</label>
            <select
              {...register('channel')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="facebook">Facebook</option>
              <option value="zalo">Zalo</option>
              <option value="offline">Tại quán / Offline</option>
              <option value="other">Khác</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Ngày giao dự kiến</label>
            <input
              type="date"
              {...register('expected_delivery_date')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>

        {/* Danh sách sản phẩm */}
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Sản phẩm trong đơn</h2>
            <button
              type="button"
              onClick={() =>
                append({ product_id: '', quantity: 1, unit_price: 0, discount_amount: 0 })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft/80"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm dòng
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="grid gap-3 rounded-xl border border-border bg-surface-muted/40 p-3 sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium text-text-muted">Sản phẩm *</label>
                  <select
                    {...register(`items.${index}.product_id`)}
                    onChange={(e) => {
                      const prod = activeProducts.find((p) => p.id === e.target.value);
                      setValue(`items.${index}.product_id`, e.target.value);
                      if (prod) {
                        setValue(`items.${index}.unit_price`, Number(prod.selling_price));
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm outline-none focus:border-primary"
                  >
                    <option value="">-- Chọn sản phẩm --</option>
                    {activeProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-text-muted">Số lượng *</label>
                  <input
                    type="number"
                    min={1}
                    {...register(`items.${index}.quantity`)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-text-muted">Đơn giá (VND)</label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    {...register(`items.${index}.unit_price`)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div className="flex items-end justify-end sm:col-span-2">
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-danger hover:bg-danger-soft"
                      aria-label="Xóa dòng"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {errors.items?.message && (
            <p className="text-xs text-danger">{errors.items.message}</p>
          )}
        </div>

        {/* Chi phí & Tổng kết */}
        <div className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2">
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-text-muted">Giảm giá đơn</label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  {...register('discount_amount')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-muted">Ship khách trả</label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  {...register('customer_shipping_fee')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-muted">Ship thực tế</label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  {...register('actual_shipping_fee')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-muted">Chi phí khác</label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  {...register('other_cost')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-text-muted">Ghi chú đơn hàng</label>
              <textarea
                rows={2}
                {...register('note')}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-primary/20 bg-primary-soft/40 p-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-text-muted">
                <span>Tạm tính</span>
                <CurrencyDisplay amount={subtotal} />
              </div>
              <div className="flex justify-between text-text-muted">
                <span>Giảm giá</span>
                <span>-<CurrencyDisplay amount={discountAmount} /></span>
              </div>
              <div className="flex justify-between text-text-muted">
                <span>Phí ship khách trả</span>
                <CurrencyDisplay amount={customerShippingFee} />
              </div>
              <div className="flex justify-between border-t border-primary/20 pt-2 text-base font-bold text-text">
                <span>Tổng khách phải trả</span>
                <CurrencyDisplay amount={totalAmount} className="text-primary" />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Link
                to="/orders"
                className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-text-muted hover:bg-surface-muted"
              >
                Hủy
              </Link>
              <button
                type="submit"
                disabled={mutation.isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
              >
                {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Tạo đơn hàng</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      <CustomerForm
        open={customerModalOpen}
        initialData={null}
        isSubmitting={createCustomerMutation.isPending}
        errorMessage={customerError}
        onClose={() => setCustomerModalOpen(false)}
        onSubmit={(values) => createCustomerMutation.mutate(values)}
      />
    </div>
  );
}
