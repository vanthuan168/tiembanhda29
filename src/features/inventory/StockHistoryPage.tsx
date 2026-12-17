import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, History } from 'lucide-react';
import { getInventoryTransactions } from '@/features/inventory/inventory.service';
import { getProducts } from '@/features/products/product.service';
import type { InventoryTransactionType } from '@/types/database.types';
import type { BadgeVariant } from '@/types/common.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { formatDateTime } from '@/utils/date';

const txTypeMeta: Record<InventoryTransactionType, { label: string; variant: BadgeVariant }> = {
  stock_in: { label: 'Nhập kho', variant: 'success' },
  stock_out: { label: 'Xuất kho', variant: 'warning' },
  adjustment_in: { label: 'Điều chỉnh tăng', variant: 'info' },
  adjustment_out: { label: 'Điều chỉnh giảm', variant: 'danger' },
  return_in: { label: 'Hoàn hàng', variant: 'info' },
};

export function StockHistoryPage() {
  const [selectedProductId, setSelectedProductId] = useState('');

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  });

  const {
    data: transactions = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['inventory-transactions', selectedProductId],
    queryFn: () => getInventoryTransactions(selectedProductId || undefined),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/inventory"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-muted"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-text">Lịch sử kho</h1>
            <p className="text-sm text-text-muted">
              Nhật ký nhập/xuất bất biến theo từng lô hàng (200 giao dịch gần nhất).
            </p>
          </div>
        </div>

        <select
          value={selectedProductId}
          onChange={(e) => setSelectedProductId(e.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
        >
          <option value="">Tất cả sản phẩm</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.sku} - {p.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          Lỗi tải lịch sử kho: {error instanceof Error ? error.message : 'Không xác định'}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Thời gian</th>
                <th className="px-4 py-3 font-semibold">Loại</th>
                <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                <th className="px-4 py-3 font-semibold">Mã lô</th>
                <th className="px-4 py-3 text-right font-semibold">Biến động</th>
                <th className="px-4 py-3 text-right font-semibold">Giá vốn/đv</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-text-muted">
                    Đang tải lịch sử kho...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center text-text-muted">
                      <History className="h-8 w-8 text-text-subtle" />
                      <p className="mt-2 font-medium text-text">Chưa có giao dịch kho nào</p>
                    </div>
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const meta = txTypeMeta[tx.transaction_type];
                  const isPositive = tx.quantity_delta > 0;
                  return (
                    <tr key={tx.id} className="hover:bg-surface-muted/50">
                      <td className="px-4 py-3 text-xs text-text-muted">
                        {formatDateTime(tx.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={meta.label} variant={meta.variant} />
                      </td>
                      <td className="px-4 py-3 font-medium text-text">
                        {tx.products?.name ?? tx.product_id}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-primary">
                        {tx.inventory_batches?.batch_code ?? '—'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold tabular-nums ${
                          isPositive ? 'text-success' : 'text-danger'
                        }`}
                      >
                        {isPositive ? `+${tx.quantity_delta}` : tx.quantity_delta}
                      </td>
                      <td className="px-4 py-3 text-right text-text-muted">
                        <CurrencyDisplay amount={Number(tx.unit_cost)} />
                      </td>
                      <td className="px-4 py-3 text-xs text-text-muted">{tx.note || '—'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
