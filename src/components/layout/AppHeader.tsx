import { Menu, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface AppHeaderProps {
  onOpenMobileMenu: () => void;
}

export function AppHeader({ onOpenMobileMenu }: AppHeaderProps) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-text-muted hover:bg-surface-muted lg:hidden"
          aria-label="Mở menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 lg:hidden">
          <img src="/logo.svg" alt="Bánh Đa 29" className="h-7 w-7 rounded-md" />
          <span className="text-sm font-bold text-text">Bánh Đa 29</span>
        </div>
        <div className="hidden lg:block">
          <StatusBadge
            label={isSupabaseConfigured ? 'Supabase connected' : 'Chưa cấu hình .env.local'}
            variant={isSupabaseConfigured ? 'success' : 'warning'}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-medium text-text">Admin</p>
          <p className="text-xs text-text-subtle">{user?.email ?? 'Chế độ xem trước'}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-text-muted hover:bg-danger-soft hover:text-danger lg:hidden"
          aria-label="Đăng xuất"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
