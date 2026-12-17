import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin, Phone } from 'lucide-react';
import { getCustomerById, getCustomerOrders } from '@/features/customers/customer.service';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime } from '@/utils/date';
import { ORDER_STATUS_META } from '@/features/orders/order-meta';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => getCustomerById(id!),
    enabled: Boolean(id),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['customer-orders', id],
    queryFn: () => getCustomerOrders(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return <p className="text-sm text-text-muted">Đang tải thông tin khách hàng...</p>;
  }

  if (!customer) {
    return <p className="text-sm text-danger">Không tìm thấy khách hàng.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/customers"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">{customer.name}</h1>
          <p className="text-sm text-text-muted">Hồ sơ khách hàng & lịch sử đơn hàng</p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-2 text-sm text-text">
            <Phone className="h-4 w-4 text-primary" />
            <span>{customer.phone || 'Chưa cập nhật SĐT'}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-text">
            <MapPin className="h-4 w-4 text-primary" />
            <span>{customer.address || 'Chưa cập nhật địa chỉ'}</span>
          </div>
        </div>
        {customer.note && <p className="mt-3 text-sm text-text-muted">Ghi chú: {customer.note}</p>}
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-text">Đơn hàng đã đặt ({orders.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã đơn</th>
                <th className="px-4 py-3 font-semibold">Ngày đặt</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Tổng tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-text-muted">
                    Khách hàng chưa có đơn hàng nào.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  return (
                    <tr key={order.id} className="hover:bg-surface-muted/50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                        <Link to={`/orders/${order.id}`} className="hover:underline">
                          {order.order_code}
                        </Link>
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
