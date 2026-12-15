import {
  ExternalLink,
  FolderTree,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Star,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { prefetchAdminRoute, warmCoreAdminRoutes } from '../../lib/adminRoutes';

export default function AdminLayout() {
  const { user, checking, logout } = useAuth();
  const { t, toggleLang } = useLanguage();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!user) return undefined;
    const timer = setTimeout(() => {
      void warmCoreAdminRoutes(location.pathname);
    }, 600);
    return () => clearTimeout(timer);
  }, [user, location.pathname]);

  const NAV_ITEMS = [
    { to: '/admin', label: t('adminNavDashboard'), icon: LayoutDashboard, end: true },
    { to: '/admin/orders', label: t('adminNavOrders'), icon: ShoppingCart },
    { to: '/admin/products', label: t('adminNavProducts'), icon: Package },
    { to: '/admin/categories', label: t('adminNavCategories'), icon: FolderTree },
    { to: '/admin/coupons', label: t('adminNavCoupons'), icon: Tag },
    { to: '/admin/reviews', label: t('adminNavReviews'), icon: Star },
    { to: '/admin/shipping', label: t('adminNavShipping'), icon: Truck },
    { to: '/admin/settings', label: t('adminNavSettings'), icon: Settings },
  ];

  if (checking) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center text-sm text-cocoa">
        {t('adminLoading')}
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-espresso text-cream">
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <Link to="/admin" className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-terracotta text-white flex items-center justify-center font-serif font-bold">
            A
          </span>
          <div>
            <div className="font-serif text-lg font-bold text-white leading-none">Avero</div>
            <div className="text-[11px] text-cream/60 mt-0.5">{t('adminConsole')}</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-cream/70 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              onMouseEnter={() => prefetchAdminRoute(item.to)}
              onFocus={() => prefetchAdminRoute(item.to)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-terracotta text-white shadow-sm'
                    : 'text-cream/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={toggleLang}
          className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 text-cream hover:bg-white/15 transition"
        >
          <span>{t('langSwitchLabel')}</span>
          <Globe className="w-3.5 h-3.5 text-terracotta" />
        </button>
        <Link
          to="/"
          target="_blank"
          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 text-cream hover:bg-white/15 transition"
        >
          <span>{t('viewLiveStore')}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/15 transition"
        >
          <LogOut className="w-4 h-4" />
          {t('signOut')} ({user.name})
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-espresso/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-sand px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 -ms-2 rounded-lg text-espresso hover:bg-cream"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif font-bold text-espresso">{t('adminLoginTitle')}</span>
          <button
            type="button"
            onClick={toggleLang}
            className="text-xs font-bold text-terracotta px-2 py-1 rounded-lg border border-sand"
          >
            {t('langSwitchLabel')}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Suspense
            fallback={
              <div className="py-16 flex justify-center" role="status" aria-label="Loading">
                <div className="w-7 h-7 rounded-full border-2 border-sand border-t-terracotta animate-spin" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
