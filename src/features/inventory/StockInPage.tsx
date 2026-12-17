import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Calculator, Loader2 } from 'lucide-react';
import { getProducts } from '@/features/products/product.service';
import { receiveStockRpc } from '@/features/inventory/inventory.service';
import { stockInSchema, type StockInFormValues } from '@/utils/validators';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';

export function StockInPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  });

  const activeProducts = products.filter((p) => p.is_active);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<StockInFormValues>({
    resolver: zodResolver(stockInSchema),
    defaultValues: {
      product_id: '',
      batch_code: '',
      quantity: 100,
      purchase_unit_cost: 30000,
      inbound_shipping_cost: 0,
      note: '',
    },
  });

  const quantity = Number(watch('quantity')) || 0;
  const purchaseUnitCost = Number(watch('purchase_unit_cost')) || 0;
  const inboundShippingCost = Number(watch('inbound_shipping_cost')) || 0;

  const totalPurchase = quantity * purchaseUnitCost + inboundShippingCost;
  const estimatedUnitCost = quantity > 0 ? Math.round((totalPurchase / quantity) * 100) / 100 : 0;

  const mutation = useMutation({
    mutationFn: receiveStockRpc,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-summary'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-batches-active'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-transactions'] });
      navigate('/inventory');
    },
    onError: (err) => {
      setServerError(err instanceof Error ? err.message : 'Nhập kho thất bại');
    },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/inventory"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Nhập kho</h1>
          <p className="text-sm text-text-muted">
            Tạo lô nhập mới và ghi nhận giá vốn thông qua RPC <code>receive_stock</code>.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit((values) => {
          setServerError(null);
          mutation.mutate(values);
        })}
        className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-xs"
      >
        {serverError && (
          <div className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
            {serverError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-text">Sản phẩm *</label>
            <select
              {...register('product_id')}
              disabled={productsLoading}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="">-- Chọn sản phẩm --</option>
              {activeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} - {p.name}
                </option>
              ))}
            </select>
            {errors.product_id && (
              <p className="mt-1 text-xs text-danger">{errors.product_id.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Mã lô nhập *</label>
            <input
              type="text"
              placeholder="VD: NK001"
              {...register('batch_code')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm uppercase outline-none focus:border-primary"
            />
            {errors.batch_code && (
              <p className="mt-1 text-xs text-danger">{errors.batch_code.message}</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-text">Số lượng nhập *</label>
            <input
              type="number"
              min={1}
              step={1}
              {...register('quantity')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
            {errors.quantity && (
              <p className="mt-1 text-xs text-danger">{errors.quantity.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Giá mua / đv (VND) *</label>
            <input
              type="number"
              min={0}
              step={500}
              {...register('purchase_unit_cost')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
            {errors.purchase_unit_cost && (
              <p className="mt-1 text-xs text-danger">{errors.purchase_unit_cost.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Phí ship nhập (VND)</label>
            <input
              type="number"
              min={0}
              step={1000}
              {...register('inbound_shipping_cost')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
            {errors.inbound_shipping_cost && (
              <p className="mt-1 text-xs text-danger">{errors.inbound_shipping_cost.message}</p>
            )}
          </div>
        </div>

        {/* Preview giá vốn */}
        <div className="rounded-xl border border-primary/20 bg-primary-soft/50 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            <Calculator className="h-4 w-4" />
            <span>Ước tính giá vốn lô nhập</span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-text-muted">Tổng chi phí lô hàng</p>
              <p className="text-lg font-bold text-text">
                <CurrencyDisplay amount={totalPurchase} />
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Giá vốn đơn vị (unit_cost)</p>
              <p className="text-lg font-bold text-primary">
                <CurrencyDisplay amount={estimatedUnitCost} />
              </p>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-text">Ghi chú</label>
          <textarea
            rows={2}
            placeholder="Nhà cung cấp, hạn sử dụng, ghi chú lô hàng..."
            {...register('note')}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Link
            to="/inventory"
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-muted hover:bg-surface-muted"
          >
            Hủy
          </Link>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Xác nhận nhập kho</span>
          </button>
        </div>
      </form>
    </div>
  );
}
