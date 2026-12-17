import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, X } from 'lucide-react';
import type { Product } from '@/types/database.types';
import { productSchema, type ProductFormValues } from '@/utils/validators';

interface ProductFormProps {
  open: boolean;
  initialData?: Product | null;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (values: ProductFormValues) => void;
}

export function ProductForm({
  open,
  initialData,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: ProductFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sku: '',
      name: '',
      description: '',
      unit: 'hộp',
      selling_price: 0,
      min_stock: 10,
      is_active: true,
    },
  });

  useEffect(() => {
    if (open) {
      if (initialData) {
        reset({
          sku: initialData.sku,
          name: initialData.name,
          description: initialData.description ?? '',
          unit: initialData.unit,
          selling_price: Number(initialData.selling_price),
          min_stock: initialData.min_stock,
          is_active: initialData.is_active,
        });
      } else {
        reset({
          sku: '',
          name: '',
          description: '',
          unit: 'hộp',
          selling_price: 0,
          min_stock: 10,
          is_active: true,
        });
      }
    }
  }, [open, initialData, reset]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-text">
            {initialData ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5">
          {errorMessage && (
            <div className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
              {errorMessage}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text">Mã SKU *</label>
              <input
                type="text"
                placeholder="VD: BD001"
                {...register('sku')}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm uppercase outline-none focus:border-primary"
              />
              {errors.sku && <p className="mt-1 text-xs text-danger">{errors.sku.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-text">Đơn vị tính *</label>
              <input
                type="text"
                placeholder="hộp, gói, kg..."
                {...register('unit')}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
              />
              {errors.unit && <p className="mt-1 text-xs text-danger">{errors.unit.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Tên sản phẩm *</label>
            <input
              type="text"
              placeholder="Bánh đa rim mắm chà bông"
              {...register('name')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
            {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text">Giá bán (VND)</label>
              <input
                type="number"
                min={0}
                step={1000}
                {...register('selling_price')}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
              />
              {errors.selling_price && (
                <p className="mt-1 text-xs text-danger">{errors.selling_price.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-text">Ngưỡng cảnh báo tồn</label>
              <input
                type="number"
                min={0}
                step={1}
                {...register('min_stock')}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
              />
              {errors.min_stock && (
                <p className="mt-1 text-xs text-danger">{errors.min_stock.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Mô tả</label>
            <textarea
              rows={2}
              placeholder="Ghi chú thêm về quy cách đóng gói..."
              {...register('description')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              {...register('is_active')}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span>Đang kinh doanh (cho phép nhập kho và bán)</span>
          </label>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-muted hover:bg-surface-muted"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{initialData ? 'Lưu thay đổi' : 'Tạo sản phẩm'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
