import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowDownToLine, Boxes, Package, Wallet } from 'lucide-react';
import { getInventorySummary } from '@/features/inventory/inventory.service';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function DashboardPage() {
  const { data: summary = [], isLoading } = useQuery({
    queryKey: ['inventory-summary'],
    queryFn: getInventorySummary,
  });

  const totalStock = summary.reduce((acc, item) => acc + Number(item.stock_quantity), 0);
  const totalInventoryValue = summary.reduce(
    (acc, item) => acc + Number(item.stock_quantity) * Number(item.average_unit_cost),
    0,
  );
  const lowStockItems = summary.filter((item) => Number(item.stock_quantity) <= item.min_stock);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Tổng quan</h1>
          <p className="mt-1 text-sm text-text-muted">
            Bánh Đa 29 Manager · Dữ liệu kho thực tế (Phase 2)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge label="Phase 2 – Inventory" variant="success" />
          <Link
            to="/inventory/stock-in"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <ArrowDownToLine className="h-4 w-4" />
            <span>Nhập kho</span>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Tổng giá trị tồn kho</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-text">
            {isLoading ? '...' : <CurrencyDisplay amount={totalInventoryValue} />}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Tổng tồn kho</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Boxes className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-text">
            {isLoading ? '...' : totalStock}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Số sản phẩm</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-text">
            {isLoading ? '...' : summary.length}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Cảnh báo tồn thấp</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning-soft text-warning">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-text">
            {isLoading ? '...' : lowStockItems.length}
          </p>
        </div>
      </div>

      {lowStockItems.length > 0 && (
        <div className="rounded-xl border border-warning/30 bg-surface p-5">
          <h2 className="text-sm font-semibold text-text">Sản phẩm cần nhập thêm hàng</h2>
          <div className="mt-3 divide-y divide-border">
            {lowStockItems.map((item) => (
              <div key={item.product_id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <span className="font-mono text-xs font-semibold text-primary">{item.sku}</span>
                  <span className="ml-2 font-medium text-text">{item.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums text-text-muted">
                    Tồn: <strong className="text-danger">{item.stock_quantity}</strong> / tối thiểu{' '}
                    {item.min_stock}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
