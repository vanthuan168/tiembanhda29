import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CreditCard, Edit2, Loader2, Trash2 } from 'lucide-react';
import type { OrderStatus } from '@/types/database.types';
import {
  deleteOrderRpc,
  getOrderById,
  recordPaymentRpc,
  transitionOrderStatusRpc,
} from '@/features/orders/order.service';
import {
  ORDER_STATUS_META,
  ORDER_TRANSITIONS,
  PAYMENT_METHOD_LABELS,
  SALES_CHANNEL_LABELS,
} from '@/features/orders/order-meta';
import { paymentSchema, type PaymentFormValues } from '@/utils/validators';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime } from '@/utils/date';

function getErrMessage(err: unknown, fallback: string) {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message;
  }
  return fallback;
}

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order', id],
    queryFn: () => getOrderById(id!),
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: ({ nextStatus }: { nextStatus: OrderStatus }) =>
      transitionOrderStatusRpc(id!, nextStatus),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-summary'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-batches-active'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-transactions'] });
    },
    onError: (err) => {
      setActionError(getErrMessage(err, 'Chuyển trạng thái thất bại'));
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: 0,
      payment_method: 'bank_transfer',
      note: '',
    },
  });

  const computedRemainingDue = order
    ? Math.max(
        Number(order.total_amount) -
          (order.payments ?? []).reduce((sum, p) => sum + Number(p.amount), 0),
        0,
      )
    : 0;

  useEffect(() => {
    if (order) {
      setValue('amount', computedRemainingDue);
    }
  }, [order, computedRemainingDue, setValue]);

  const paymentMutation = useMutation({
    mutationFn: (values: PaymentFormValues) => recordPaymentRpc(id!, values),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      reset({ amount: 0, payment_method: 'bank_transfer', note: '' });
    },
    onError: (err) => {
      setActionError(getErrMessage(err, 'Ghi nhận thanh toán thất bại'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteOrderRpc(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate('/orders', { replace: true });
    },
    onError: (err) => {
      setActionError(getErrMessage(err, 'Xóa đơn hàng thất bại'));
    },
  });

  if (isLoading) {
    return <p className="text-sm text-text-muted">Đang tải chi tiết đơn hàng...</p>;
  }

  if (error || !order) {
    return <p className="text-sm text-danger">Không tìm thấy đơn hàng.</p>;
  }

  const meta = ORDER_STATUS_META[order.status];
  const transitions = ORDER_TRANSITIONS[order.status];
  const items = order.order_items ?? [];
  const payments = order.payments ?? [];
  const history = [...(order.order_status_history ?? [])].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const remainingDue = Math.max(Number(order.total_amount) - totalPaid, 0);
  const totalCogs = items.reduce(
    (sum, item) => sum + (item.unit_cost != null ? Number(item.unit_cost) * item.quantity : 0),
    0,
  );
  const hasCogs = items.some((i) => i.unit_cost != null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/orders"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-muted"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-mono text-2xl font-bold text-text">{order.order_code}</h1>
              <StatusBadge label={meta.label} variant={meta.variant} />
            </div>
            <p className="text-xs text-text-muted">
              Đặt lúc {formatDateTime(order.order_date)} · Kênh:{' '}
              {SALES_CHANNEL_LABELS[order.channel]}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(order.status === 'pending' || order.status === 'cancelled') && payments.length === 0 && (
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (window.confirm(`Bạn chắc chắn muốn xóa vĩnh viễn đơn ${order.order_code}?`)) {
                  deleteMutation.mutate();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 bg-surface px-3.5 py-2 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              <span>Xóa đơn</span>
            </button>
          )}
          {order.status !== 'cancelled' && order.status !== 'returned' && (
            <Link
              to={`/orders/${order.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text hover:bg-surface-muted"
            >
              <Edit2 className="h-4 w-4" />
              <span>Chỉnh sửa</span>
            </Link>
          )}
          {transitions.map((t) => (
            <button
              key={t.status}
              type="button"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ nextStatus: t.status })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${
                t.tone === 'primary'
                  ? 'bg-primary text-primary-foreground hover:bg-primary-hover'
                  : t.tone === 'danger'
                    ? 'border border-danger/30 bg-danger-soft text-danger hover:bg-danger-soft/80'
                    : 'border border-border bg-surface text-text hover:bg-surface-muted'
              }`}
            >
              {statusMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Cột trái: Sản phẩm + Thanh toán */}
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold text-text">Chi tiết sản phẩm</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Sản phẩm</th>
                    <th className="px-4 py-2.5 text-right font-semibold">SL</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Đơn giá</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Giá vốn FIFO</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-text">
                          {item.products?.name ?? item.product_id}
                        </p>
                        <p className="font-mono text-xs text-text-subtle">{item.products?.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{item.quantity}</td>
                      <td className="px-4 py-3 text-right">
                        <CurrencyDisplay amount={Number(item.unit_price)} />
                      </td>
                      <td className="px-4 py-3 text-right text-text-muted">
                        {item.unit_cost != null ? (
                          <CurrencyDisplay amount={Number(item.unit_cost)} />
                        ) : (
                          'Chưa xuất'
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-text">
                        <CurrencyDisplay amount={Number(item.line_total)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-1.5 border-t border-border bg-surface-muted/40 px-4 py-3 text-sm">
              <div className="flex justify-between text-text-muted">
                <span>Tạm tính</span>
                <CurrencyDisplay amount={Number(order.subtotal)} />
              </div>
              <div className="flex justify-between text-text-muted">
                <span>Giảm giá</span>
                <span>-<CurrencyDisplay amount={Number(order.discount_amount)} /></span>
              </div>
              <div className="flex justify-between text-text-muted">
                <span>Phí ship khách trả</span>
                <CurrencyDisplay amount={Number(order.customer_shipping_fee)} />
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-bold text-text">
                <span>Tổng thanh toán</span>
                <CurrencyDisplay amount={Number(order.total_amount)} className="text-primary" />
              </div>
              {hasCogs && (
                <div className="flex justify-between text-xs text-text-muted">
                  <span>Tổng giá vốn FIFO</span>
                  <CurrencyDisplay amount={totalCogs} />
                </div>
              )}
            </div>
          </div>

          {/* Thanh toán */}
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-text">
                <CreditCard className="h-4 w-4 text-primary" />
                <span>Thanh toán</span>
              </h2>
              <span className="text-xs text-text-muted">
                Đã thu: <strong className="text-success"><CurrencyDisplay amount={totalPaid} /></strong> ·
                Còn lại: <strong className="text-text"><CurrencyDisplay amount={remainingDue} /></strong>
              </span>
            </div>

            {payments.length > 0 && (
              <div className="mt-3 divide-y divide-border rounded-lg border border-border">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-3 py-2 text-sm">
                    <div>
                      <p className="font-medium text-text">
                        {PAYMENT_METHOD_LABELS[p.payment_method]}
                      </p>
                      <p className="text-xs text-text-subtle">
                        {formatDateTime(p.payment_date)} {p.note ? `· ${p.note}` : ''}
                      </p>
                    </div>
                    <CurrencyDisplay amount={Number(p.amount)} className="font-semibold text-success" />
                  </div>
                ))}
              </div>
            )}

            {order.status !== 'cancelled' && (
              <form
                onSubmit={handleSubmit((values) => paymentMutation.mutate(values))}
                className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-12"
              >
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-text-muted">Số tiền thu *</label>
                  <input
                    type="number"
                    min={1}
                    step="any"
                    placeholder={String(remainingDue)}
                    {...register('amount')}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  {errors.amount && (
                    <p className="mt-1 text-xs text-danger">{errors.amount.message}</p>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-text-muted">Phương thức</label>
                  <select
                    {...register('payment_method')}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm outline-none focus:border-primary"
                  >
                    <option value="bank_transfer">Chuyển khoản</option>
                    <option value="cash">Tiền mặt</option>
                    <option value="cod">COD</option>
                    <option value="other">Khác</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-text-muted">Ghi chú</label>
                  <input
                    type="text"
                    placeholder="CK Vietcombank..."
                    {...register('note')}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div className="flex items-end sm:col-span-2">
                  <button
                    type="submit"
                    disabled={paymentMutation.isPending}
                    className="w-full rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                  >
                    Ghi thu
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Cột phải: Khách hàng + Lịch sử trạng thái */}
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-surface p-5">
            <h2 className="text-sm font-semibold text-text">Khách hàng</h2>
            {order.customers ? (
              <div className="mt-2 space-y-1 text-sm">
                <Link
                  to={`/customers/${order.customers.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {order.customers.name}
                </Link>
                <p className="text-text-muted">{order.customers.phone || 'Chưa có SĐT'}</p>
                <p className="text-text-muted">{order.customers.address || 'Chưa có địa chỉ'}</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-text-muted">Khách lẻ</p>
            )}
            {order.note && (
              <p className="mt-3 border-t border-border pt-3 text-xs text-text-muted">
                Ghi chú: {order.note}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <h2 className="text-sm font-semibold text-text">Lịch sử trạng thái</h2>
            <div className="mt-3 space-y-3">
              {history.map((h) => {
                const hMeta = ORDER_STATUS_META[h.new_status];
                return (
                  <div key={h.id} className="border-l-2 border-primary/40 pl-3 text-xs">
                    <div className="flex items-center gap-2">
                      <StatusBadge label={hMeta.label} variant={hMeta.variant} />
                    </div>
                    <p className="mt-1 text-text-subtle">{formatDateTime(h.created_at)}</p>
                    {h.note && <p className="mt-0.5 text-text-muted">{h.note}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
