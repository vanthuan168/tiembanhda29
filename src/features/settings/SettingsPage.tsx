import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { StoreSettings } from '@/types/database.types';
import { storeSettingsSchema, type StoreSettingsFormValues } from '@/utils/validators';

async function getStoreSettings(): Promise<StoreSettings | null> {
  const { data, error } = await supabase.from('store_settings').select('*').maybeSingle();
  if (error) throw error;
  return (data as StoreSettings | null) ?? null;
}

async function updateStoreSettings(id: string, values: StoreSettingsFormValues) {
  const { error } = await supabase
    .from('store_settings')
    .update({
      store_name: values.store_name,
      low_stock_threshold: values.low_stock_threshold,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) throw error;
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [savedNotice, setSavedNotice] = useState(false);

  const { data: settings, isLoading, error } = useQuery({
    queryKey: ['store-settings'],
    queryFn: getStoreSettings,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StoreSettingsFormValues>({
    resolver: zodResolver(storeSettingsSchema),
    defaultValues: {
      store_name: 'Bánh Đa 29',
      low_stock_threshold: 10,
    },
  });

  useEffect(() => {
    if (settings) {
      reset({
        store_name: settings.store_name,
        low_stock_threshold: settings.low_stock_threshold,
      });
    }
  }, [settings, reset]);

  const mutation = useMutation({
    mutationFn: (values: StoreSettingsFormValues) => {
      if (!settings) {
        throw new Error('Chưa có bản ghi store_settings. Hãy chạy file seed.sql trên Supabase.');
      }
      return updateStoreSettings(settings.id, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['store-settings'] });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    },
  });

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text">Cài đặt cửa hàng</h1>
        <p className="mt-1 text-sm text-text-muted">
          Cấu hình thông tin cơ bản cho Bánh Đa 29 Manager.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          Lỗi tải cài đặt: {error instanceof Error ? error.message : 'Không xác định'}
        </div>
      )}

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success-soft px-4 py-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4" />
          <span>Đã lưu cài đặt thành công.</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
        className="space-y-4 rounded-2xl border border-border bg-surface p-6"
      >
        {mutation.error && (
          <div className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
            {mutation.error instanceof Error ? mutation.error.message : 'Lưu cài đặt thất bại'}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-text">Tên cửa hàng</label>
          <input
            type="text"
            disabled={isLoading}
            {...register('store_name')}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
          {errors.store_name && (
            <p className="mt-1 text-xs text-danger">{errors.store_name.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-text">Ngưỡng cảnh báo tồn mặc định</label>
          <input
            type="number"
            min={0}
            disabled={isLoading}
            {...register('low_stock_threshold')}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
          {errors.low_stock_threshold && (
            <p className="mt-1 text-xs text-danger">{errors.low_stock_threshold.message}</p>
          )}
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <button
            type="submit"
            disabled={isLoading || mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Lưu thay đổi</span>
          </button>
        </div>
      </form>
    </div>
  );
}
