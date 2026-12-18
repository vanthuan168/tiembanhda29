import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowDownToLine, Boxes, Plus, ShoppingCart, Wallet } from 'lucide-react';
import { getInventorySummary } from '@/features/inventory/inventory.service';
import { getOrders } from '@/features/orders/order.service';
import { getReportSummary } from '@/features/reports/reports.service';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function DashboardPage() {
  const { data: summary = [], isLoading: invLoading } = useQuery({
    queryKey: ['inventory-summary'],
    queryFn: getInventorySummary,
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['orders', 'all'],
    queryFn: () => getOrders('all'),
  });

  const { data: monthReport, isLoading: reportLoading } = useQuery({
    queryKey: ['reports-summary', 'month'],
    queryFn: () => getReportSummary('month'),
  });

  const totalInventoryValue = summary.reduce(
    (acc, item) => acc + Number(item.stock_quantity) * Number(item.average_unit_cost),
    0,
  );
  const lowStockItems = summary.filter((item) => Number(item.stock_quantity) <= item.min_stock);
  const activeOrdersCount = orders.filter((o) =>
    ['pending', 'confirmed', 'preparing', 'shipping'].includes(o.status),
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Tổng quan</h1>
          <p className="mt-1 text-sm text-text-muted">
            Bánh Đa 29 Manager · Doanh thu, Đơn hàng & Tồn kho thời gian thực
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/inventory/stock-in"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text hover:bg-surface-muted"
          >
            <ArrowDownToLine className="h-4 w-4" />
            <span>Nhập kho</span>
          </Link>
          <Link
            to="/orders/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo đơn</span>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Doanh thu tháng này</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-text">
            {reportLoading ? '...' : <CurrencyDisplay amount={monthReport?.revenue ?? 0} />}
          </p>
          <p className="mt-1 text-xs text-text-subtle">
            Lợi nhuận ròng:{' '}
            <CurrencyDisplay
              amount={monthReport?.netProfit ?? 0}
              className={(monthReport?.netProfit ?? 0) >= 0 ? 'text-success' : 'text-danger'}
            />
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Đơn đang xử lý</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-info-soft text-info">
              <ShoppingCart className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-text">
            {ordersLoading ? '...' : activeOrdersCount}
          </p>
          <Link to="/orders" className="mt-1 inline-block text-xs font-medium text-primary hover:underline">
            Xem danh sách đơn →
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Giá trị tồn kho</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Boxes className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-text">
            {invLoading ? '...' : <CurrencyDisplay amount={totalInventoryValue} />}
          </p>
          <Link to="/inventory" className="mt-1 inline-block text-xs font-medium text-primary hover:underline">
            Quản lý kho FIFO →
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Cảnh báo tồn thấp</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning-soft text-warning">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-text">
            {invLoading ? '...' : lowStockItems.length}
          </p>
          <div className="mt-1">
            <StatusBadge
              label={lowStockItems.length > 0 ? 'Cần nhập thêm' : 'Tồn kho ổn định'}
              variant={lowStockItems.length > 0 ? 'warning' : 'success'}
            />
          </div>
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
                <span className="tabular-nums text-text-muted">
                  Tồn: <strong className="text-danger">{item.stock_quantity}</strong> / tối thiểu{' '}
                  {item.min_stock}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
