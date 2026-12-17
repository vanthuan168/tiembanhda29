import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, X } from 'lucide-react';
import type { Customer } from '@/types/database.types';
import { customerSchema, type CustomerFormValues } from '@/utils/validators';

interface CustomerFormProps {
  open: boolean;
  initialData?: Customer | null;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (values: CustomerFormValues) => void;
}

export function CustomerForm({
  open,
  initialData,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: CustomerFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      note: '',
    },
  });

  useEffect(() => {
    if (open) {
      if (initialData) {
        reset({
          name: initialData.name,
          phone: initialData.phone ?? '',
          address: initialData.address ?? '',
          note: initialData.note ?? '',
        });
      } else {
        reset({ name: '', phone: '', address: '', note: '' });
      }
    }
  }, [open, initialData, reset]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-text">
            {initialData ? 'Cập nhật khách hàng' : 'Thêm khách hàng mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"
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

          <div>
            <label className="block text-sm font-medium text-text">Tên khách hàng *</label>
            <input
              type="text"
              placeholder="Nguyễn Văn A"
              {...register('name')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
            {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Số điện thoại</label>
            <input
              type="text"
              placeholder="0901234567"
              {...register('phone')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Địa chỉ giao hàng</label>
            <input
              type="text"
              placeholder="Số nhà, đường, quận/huyện..."
              {...register('address')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text">Ghi chú</label>
            <textarea
              rows={2}
              placeholder="Khách sỉ, thích cay ít..."
              {...register('note')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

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
              <span>{initialData ? 'Lưu thay đổi' : 'Thêm khách hàng'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
