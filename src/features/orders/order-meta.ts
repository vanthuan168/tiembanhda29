import type { BadgeVariant } from '@/types/common.types';
import type { OrderStatus, PaymentMethod, SalesChannel } from '@/types/database.types';

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: 'Chờ xác nhận', variant: 'default' },
  confirmed: { label: 'Đã xác nhận', variant: 'info' },
  preparing: { label: 'Đang chuẩn bị', variant: 'warning' },
  shipping: { label: 'Đang giao hàng', variant: 'info' },
  delivered: { label: 'Đã giao', variant: 'success' },
  cancelled: { label: 'Đã hủy', variant: 'danger' },
  returned: { label: 'Hoàn hàng', variant: 'danger' },
};

export const ORDER_TRANSITIONS: Record<
  OrderStatus,
  { status: OrderStatus; label: string; tone: 'primary' | 'danger' | 'neutral' }[]
> = {
  pending: [
    { status: 'confirmed', label: 'Xác nhận đơn', tone: 'primary' },
    { status: 'cancelled', label: 'Hủy đơn', tone: 'danger' },
  ],
  confirmed: [
    { status: 'preparing', label: 'Bắt đầu chuẩn bị', tone: 'neutral' },
    { status: 'shipping', label: 'Xuất kho & Giao hàng (FIFO)', tone: 'primary' },
    { status: 'cancelled', label: 'Hủy đơn', tone: 'danger' },
  ],
  preparing: [
    { status: 'shipping', label: 'Xuất kho & Giao hàng (FIFO)', tone: 'primary' },
    { status: 'cancelled', label: 'Hủy đơn', tone: 'danger' },
  ],
  shipping: [
    { status: 'delivered', label: 'Xác nhận đã giao', tone: 'primary' },
    { status: 'returned', label: 'Khách hoàn hàng', tone: 'danger' },
  ],
  delivered: [{ status: 'returned', label: 'Khách hoàn hàng', tone: 'danger' }],
  cancelled: [],
  returned: [],
};

export const SALES_CHANNEL_LABELS: Record<SalesChannel, string> = {
  facebook: 'Facebook',
  zalo: 'Zalo',
  offline: 'Tại quán / Offline',
  other: 'Khác',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Tiền mặt',
  bank_transfer: 'Chuyển khoản',
  cod: 'COD (Thu hộ)',
  other: 'Khác',
};
