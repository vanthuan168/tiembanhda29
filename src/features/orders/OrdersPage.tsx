import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search, ShoppingCart } from 'lucide-react';
import type { OrderStatus } from '@/types/database.types';
import { getOrders } from '@/features/orders/order.service';
import { ORDER_STATUS_META, SALES_CHANNEL_LABELS } from '@/features/orders/order-meta';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime } from '@/utils/date';

const STATUS_FILTERS: { value: OrderStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pending', label: 'Chờ xác nhận' },
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'preparing', label: 'Đang chuẩn bị' },
  { value: 'shipping', label: 'Đang giao' },
  { value: 'delivered', label: 'Đã giao' },
  { value: 'cancelled', label: 'Đã hủy' },
  { value: 'returned', label: 'Hoàn hàng' },
];

export function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [search, setSearch] = useState('');

  const { data: orders = [], isLoading, error } = useQuery({
    queryKey: ['orders', statusFilter],
    queryFn: () => getOrders(statusFilter),
  });

  const filtered = orders.filter(
    (o) =>
      o.order_code.toLowerCase().includes(search.toLowerCase()) ||
      (o.customers?.name ?? '').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Đơn hàng</h1>
          <p className="mt-1 text-sm text-text-muted">
            Quản lý đơn hàng, xuất kho FIFO khi giao hàng và theo dõi thanh toán.
          </p>
        </div>
        <Link
          to="/orders/new"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          <span>Tạo đơn hàng</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn hoặc tên khách..."
            className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === f.value
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-surface text-text-muted hover:bg-surface-muted'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          Lỗi tải đơn hàng: {error instanceof Error ? error.message : 'Không xác định'}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã đơn</th>
                <th className="px-4 py-3 font-semibold">Khách hàng</th>
                <th className="px-4 py-3 font-semibold">Kênh</th>
                <th className="px-4 py-3 font-semibold">Ngày đặt</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Tổng tiền</th>
                <th className="px-4 py-3 text-right font-semibold">Đã thu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-text-muted">
                    Đang tải danh sách đơn hàng...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center text-text-muted">
                      <ShoppingCart className="h-8 w-8 text-text-subtle" />
                      <p className="mt-2 font-medium text-text">Chưa có đơn hàng nào</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  const paid = (order.payments ?? []).reduce((s, p) => s + Number(p.amount), 0);
                  return (
                    <tr key={order.id} className="hover:bg-surface-muted/50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                        <Link to={`/orders/${order.id}`} className="hover:underline">
                          {order.order_code}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium text-text">
                        {order.customers?.name ?? 'Khách lẻ'}
                      </td>
                      <td className="px-4 py-3 text-xs text-text-muted">
                        {SALES_CHANNEL_LABELS[order.channel]}
                      </td>
                      <td className="px-4 py-3 text-xs text-text-muted">
                        {formatDateTime(order.order_date)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={meta.label} variant={meta.variant} />
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-text">
                        <CurrencyDisplay amount={Number(order.total_amount)} />
                      </td>
                      <td className="px-4 py-3 text-right text-text-muted">
                        <CurrencyDisplay
                          amount={paid}
                          className={
                            paid >= Number(order.total_amount) && Number(order.total_amount) > 0
                              ? 'font-medium text-success'
                              : ''
                          }
                        />
                      </td>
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
