import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { AppLayout } from '@/components/layout/AppLayout';
import { PlaceholderPage } from '@/components/shared/PlaceholderPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ProductsPage } from '@/features/products/ProductsPage';
import { InventoryPage } from '@/features/inventory/InventoryPage';
import { StockInPage } from '@/features/inventory/StockInPage';
import { StockHistoryPage } from '@/features/inventory/StockHistoryPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

function ProtectedRoute() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-primary">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  if (isSupabaseConfigured && !session) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />

            <Route path="/products" element={<ProductsPage />} />

            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/inventory/stock-in" element={<StockInPage />} />
            <Route path="/inventory/history" element={<StockHistoryPage />} />

            <Route
              path="/orders"
              element={
                <PlaceholderPage
                  title="Đơn hàng"
                  description="Quản lý danh sách đơn hàng và trạng thái giao hàng."
                  phase="Phase 3"
                />
              }
            />
            <Route
              path="/orders/new"
              element={
                <PlaceholderPage
                  title="Tạo đơn hàng"
                  description="Tạo đơn hàng mới theo kênh bán và kiểm tra tồn khả dụng."
                  phase="Phase 3"
                />
              }
            />
            <Route
              path="/orders/:id"
              element={
                <PlaceholderPage
                  title="Chi tiết đơn hàng"
                  description="Xem trạng thái, xuất kho FIFO và lịch sử thanh toán của đơn."
                  phase="Phase 3"
                />
              }
            />

            <Route
              path="/customers"
              element={
                <PlaceholderPage
                  title="Khách hàng"
                  description="Danh sách khách hàng và lịch sử mua hàng."
                  phase="Phase 3"
                />
              }
            />
            <Route
              path="/customers/:id"
              element={
                <PlaceholderPage
                  title="Chi tiết khách hàng"
                  description="Thông tin liên hệ và các đơn hàng đã đặt."
                  phase="Phase 3"
                />
              }
            />

            <Route
              path="/finance"
              element={
                <PlaceholderPage
                  title="Tài chính"
                  description="Quản lý thu chi, thanh toán và chi phí vận hành."
                  phase="Phase 4"
                />
              }
            />
            <Route
              path="/reports"
              element={
                <PlaceholderPage
                  title="Báo cáo"
                  description="Báo cáo doanh thu, giá vốn FIFO và lợi nhuận gộp."
                  phase="Phase 4"
                />
              }
            />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
