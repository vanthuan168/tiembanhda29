import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { NAV_ITEMS } from '@/components/layout/nav-items';

interface MobileNavigationProps {
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

export function MobileNavigation({ drawerOpen, onCloseDrawer }: MobileNavigationProps) {
  const primaryItems = NAV_ITEMS.filter((item) => item.mobilePrimary);

  return (
    <>
      {/* Mobile Slide-over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={onCloseDrawer} />
          <div className="relative z-50 flex w-72 max-w-[80vw] flex-col bg-surface shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2.5">
                <img src="/logo.svg" alt="Bánh Đa 29" className="h-8 w-8 rounded-lg" />
                <span className="text-sm font-bold text-text">Bánh Đa 29 Manager</span>
              </div>
              <button
                type="button"
                onClick={onCloseDrawer}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-muted hover:bg-surface-muted"
                aria-label="Đóng menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onCloseDrawer}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-primary-soft text-primary'
                          : 'text-text-muted hover:bg-surface-muted hover:text-text'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface lg:hidden">
        <div className="grid grid-cols-4">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                    isActive ? 'text-primary' : 'text-text-subtle'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
}
