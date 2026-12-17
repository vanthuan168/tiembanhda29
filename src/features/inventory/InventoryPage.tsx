import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDownToLine, ArrowUpFromLine, Boxes, History, Loader2, X } from 'lucide-react';
import {
  getActiveBatches,
  getInventorySummary,
  issueStockRpc,
} from '@/features/inventory/inventory.service';
import { stockOutSchema, type StockOutFormValues } from '@/utils/validators';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime } from '@/utils/date';
import { formatVND } from '@/utils/currency';

export function InventoryPage() {
  const queryClient = useQueryClient();
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issueResult, setIssueResult] = useState<string | null>(null);
  const [issueError, setIssueError] = useState<string | null>(null);

  const {
    data: summary = [],
    isLoading: summaryLoading,
    error: summaryError,
  } = useQuery({
    queryKey: ['inventory-summary'],
    queryFn: getInventorySummary,
  });

  const { data: activeBatches = [], isLoading: batchesLoading } = useQuery({
    queryKey: ['inventory-batches-active'],
    queryFn: getActiveBatches,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StockOutFormValues>({
    resolver: zodResolver(stockOutSchema),
    defaultValues: {
      product_id: '',
      quantity: 1,
      note: '',
    },
  });

  const issueMutation = useMutation({
    mutationFn: issueStockRpc,
    onSuccess: (totalCost) => {
      queryClient.invalidateQueries({ queryKey: ['inventory-summary'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-batches-active'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-transactions'] });
      setIssueError(null);
      setIssueResult(`Xuất kho FIFO thành công! Tổng giá vốn xuất: ${formatVND(totalCost)}.`);
      setIssueModalOpen(false);
      reset({ product_id: '', quantity: 1, note: '' });
    },
    onError: (err) => {
      setIssueError(err instanceof Error ? err.message : 'Xuất kho thất bại');
    },
  });

  const openIssueModal = (productId?: string) => {
    setIssueError(null);
    reset({
      product_id: productId ?? summary[0]?.product_id ?? '',
      quantity: 1,
      note: '',
    });
    setIssueModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Tồn kho</h1>
          <p className="mt-1 text-sm text-text-muted">
            Tồn kho thực tế và giá vốn bình quân được tính tự động từ các lô nhập FIFO.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/inventory/history"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text hover:bg-surface-muted"
          >
            <History className="h-4 w-4" />
            <span>Lịch sử kho</span>
          </Link>
          <button
            type="button"
            onClick={() => openIssueModal()}
            disabled={summary.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary-soft px-3.5 py-2 text-sm font-semibold text-primary hover:bg-primary-soft/80 disabled:opacity-50"
          >
            <ArrowUpFromLine className="h-4 w-4" />
            <span>Xuất kho FIFO</span>
          </button>
          <Link
            to="/inventory/stock-in"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <ArrowDownToLine className="h-4 w-4" />
            <span>Nhập kho</span>
          </Link>
        </div>
      </div>

      {issueResult && (
        <div className="flex items-center justify-between rounded-xl border border-success/30 bg-success-soft px-4 py-3 text-sm text-success">
          <span>{issueResult}</span>
          <button
            type="button"
            onClick={() => setIssueResult(null)}
            className="text-xs font-semibold underline"
          >
            Đóng
          </button>
        </div>
      )}

      {summaryError && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          Lỗi tải tồn kho: {summaryError instanceof Error ? summaryError.message : 'Không xác định'}
        </div>
      )}

      {/* Bảng tổng hợp tồn kho */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-text">Tổng hợp tồn kho theo sản phẩm</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                <th className="px-4 py-3 text-right font-semibold">Tồn kho</th>
                <th className="px-4 py-3 text-right font-semibold">Giá vốn BQ</th>
                <th className="px-4 py-3 text-right font-semibold">Giá trị tồn</th>
                <th className="px-4 py-3 text-right font-semibold">Giá bán</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {summaryLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-text-muted">
                    Đang tải dữ liệu tồn kho...
                  </td>
                </tr>
              ) : summary.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center text-text-muted">
                      <Boxes className="h-8 w-8 text-text-subtle" />
                      <p className="mt-2 font-medium text-text">Chưa có dữ liệu tồn kho</p>
                      <p className="text-xs">Hãy tạo sản phẩm và thực hiện nhập kho lô đầu tiên.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                summary.map((item) => {
                  const qty = Number(item.stock_quantity);
                  const avgCost = Number(item.average_unit_cost);
                  const isOut = qty <= 0;
                  const isLow = qty > 0 && qty <= item.min_stock;

                  return (
                    <tr key={item.product_id} className="hover:bg-surface-muted/50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3 font-medium text-text">{item.name}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-text">
                        {qty} <span className="text-xs font-normal text-text-subtle">{item.unit}</span>
                      </td>
                      <td className="px-4 py-3 text-right text-text-muted">
                        <CurrencyDisplay amount={avgCost} />
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-text">
                        <CurrencyDisplay amount={qty * avgCost} />
                      </td>
                      <td className="px-4 py-3 text-right text-text-muted">
                        <CurrencyDisplay amount={Number(item.selling_price)} />
                      </td>
                      <td className="px-4 py-3">
                        {isOut ? (
                          <StatusBadge label="Hết hàng" variant="danger" />
                        ) : isLow ? (
                          <StatusBadge label="Sắp hết" variant="warning" />
                        ) : (
                          <StatusBadge label="Còn hàng" variant="success" />
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bảng các lô hàng đang còn tồn (FIFO order) */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-text">
            Các lô hàng đang còn tồn (thứ tự xuất FIFO: cũ nhất trước)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã lô</th>
                <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                <th className="px-4 py-3 font-semibold">Ngày nhập</th>
                <th className="px-4 py-3 text-right font-semibold">Còn lại / Nhập</th>
                <th className="px-4 py-3 text-right font-semibold">Giá vốn/đv</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {batchesLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                    Đang tải danh sách lô...
                  </td>
                </tr>
              ) : activeBatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                    Hiện chưa có lô hàng nào còn tồn.
                  </td>
                </tr>
              ) : (
                activeBatches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-surface-muted/50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                      {batch.batch_code}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-text">
                        {batch.products?.name ?? batch.product_id}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {formatDateTime(batch.received_at)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className="font-semibold text-text">{batch.quantity_remaining}</span>
                      <span className="text-text-subtle"> / {batch.quantity_received}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-text">
                      <CurrencyDisplay amount={Number(batch.unit_cost)} />
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">{batch.note || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal xuất kho FIFO thủ công */}
      {issueModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-text">Xuất kho FIFO (Thủ công)</h2>
              <button
                type="button"
                onClick={() => setIssueModalOpen(false)}
                className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit((values) => issueMutation.mutate(values))}
              className="space-y-4 p-5"
            >
              {issueError && (
                <div className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
                  {issueError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-text">Sản phẩm *</label>
                <select
                  {...register('product_id')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="">-- Chọn sản phẩm --</option>
                  {summary.map((item) => (
                    <option key={item.product_id} value={item.product_id}>
                      {item.sku} - {item.name} (Tồn: {item.stock_quantity})
                    </option>
                  ))}
                </select>
                {errors.product_id && (
                  <p className="mt-1 text-xs text-danger">{errors.product_id.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-text">Số lượng xuất *</label>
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
                <label className="block text-sm font-medium text-text">Ghi chú</label>
                <input
                  type="text"
                  placeholder="VD: Kiểm thử FIFO, xuất mẫu..."
                  {...register('note')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setIssueModalOpen(false)}
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-muted hover:bg-surface-muted"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={issueMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                >
                  {issueMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Xác nhận xuất FIFO</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
