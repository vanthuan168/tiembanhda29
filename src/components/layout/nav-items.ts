import {
  BarChart3,
  Boxes,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  mobilePrimary?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Tổng quan', to: '/dashboard', icon: LayoutDashboard, mobilePrimary: true },
  { label: 'Sản phẩm', to: '/products', icon: Package },
  { label: 'Kho hàng', to: '/inventory', icon: Boxes, mobilePrimary: true },
  { label: 'Đơn hàng', to: '/orders', icon: ShoppingCart, mobilePrimary: true },
  { label: 'Khách hàng', to: '/customers', icon: Users },
  { label: 'Tài chính', to: '/finance', icon: Wallet, mobilePrimary: true },
  { label: 'Báo cáo', to: '/reports', icon: BarChart3 },
  { label: 'Cài đặt', to: '/settings', icon: Settings },
];
