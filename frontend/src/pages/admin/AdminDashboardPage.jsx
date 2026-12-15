import { AlertTriangle, Clock, DollarSign, Package, ShoppingCart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { cachedApiRequest, peekApiCache } from '../../lib/api';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-700',
};

export default function AdminDashboardPage() {
  const { t, loc, formatPrice, translateGov, translateStatus } = useLanguage();
  const [data, setData] = useState(() => peekApiCache('/api/admin/dashboard'));
  const [loading, setLoading] = useState(() => !peekApiCache('/api/admin/dashboard'));

  useEffect(() => {
    let active = true;
    cachedApiRequest('/api/admin/dashboard', { ttlMs: 30000 })
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="text-sm text-cocoa py-10">{t('loadingDots')}</div>;
  }

  const kpis = data?.kpis || {};
  const statusCounts = data?.orders_by_status || {};
  const recentOrders = data?.recent_orders || [];
  const lowStock = data?.low_stock_products || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
            {t('adminNavDashboard')}
          </h1>
          <p className="text-sm text-cocoa mt-0.5">{t('dashboardSub')}</p>
        </div>
        <Link
          to="/admin/orders"
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark transition"
        >
          {t('manageAllOrders')}
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-sand p-5">
          <div className="flex items-center justify-between text-cocoa text-xs font-semibold uppercase tracking-wider">
            <span>{t('kpiRevenue')}</span>
            <DollarSign className="w-4 h-4 text-terracotta" />
          </div>
          <div className="font-serif text-2xl font-bold text-espresso mt-2">
            {formatPrice(kpis.total_revenue)}
          </div>
          <div className="text-xs text-cocoa mt-1">{t('kpiRevenueSub')}</div>
        </div>

        <div className="bg-white rounded-2xl border border-sand p-5">
          <div className="flex items-center justify-between text-cocoa text-xs font-semibold uppercase tracking-wider">
            <span>{t('kpiOrders')}</span>
            <ShoppingCart className="w-4 h-4 text-terracotta" />
          </div>
          <div className="font-serif text-2xl font-bold text-espresso mt-2">
            {kpis.total_orders ?? 0}
          </div>
          <div className="text-xs text-cocoa mt-1">{t('kpiOrdersSub')}</div>
        </div>

        <div className="bg-white rounded-2xl border border-sand p-5">
          <div className="flex items-center justify-between text-cocoa text-xs font-semibold uppercase tracking-wider">
            <span>{t('kpiPending')}</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-amber-700 mt-2">
            {kpis.pending_orders ?? 0}
          </div>
          <div className="text-xs text-cocoa mt-1">{t('kpiPendingSub')}</div>
        </div>

        <div className="bg-white rounded-2xl border border-sand p-5">
          <div className="flex items-center justify-between text-cocoa text-xs font-semibold uppercase tracking-wider">
            <span>{t('kpiProducts')}</span>
            <Package className="w-4 h-4 text-sage" />
          </div>
          <div className="font-serif text-2xl font-bold text-espresso mt-2">
            {kpis.total_products ?? 0}
          </div>
          <div className="text-xs text-cocoa mt-1">
            {t('kpiLowStockSub', { count: kpis.low_stock_count ?? 0 })}
          </div>
        </div>
      </div>

      {/* Status Breakdown */}
      <div className="flex flex-wrap gap-2">
        {['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((status) => (
          <Link
            key={status}
            to={`/admin/orders?status=${status}`}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-sand text-xs font-semibold text-espresso hover:border-terracotta transition"
          >
            <span className={`px-2 py-0.5 rounded-full capitalize ${STATUS_BADGE[status]}`}>
              {translateStatus(status)}
            </span>
            <span>{statusCounts[status] ?? 0}</span>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-sand overflow-hidden">
          <div className="px-5 py-4 border-b border-sand flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-espresso">{t('recentOrders')}</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-terracotta hover:underline">
              {t('seeAll')}
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-cream text-xs uppercase text-cocoa">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">{t('fullNameLbl').replace(' *', '')}</th>
                  <th className="px-4 py-3">{t('governorateLbl').replace(' *', '')}</th>
                  <th className="px-4 py-3">{t('totalDue')}</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-cream/50">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-espresso">
                      {order.order_number}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-espresso">{order.customer_name}</div>
                      <div className="text-xs text-cocoa">{order.customer_phone}</div>
                    </td>
                    <td className="px-4 py-3 text-cocoa">{translateGov(order.governorate)}</td>
                    <td className="px-4 py-3 font-semibold text-espresso">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                          STATUS_BADGE[order.status] || 'bg-sand text-espresso'
                        }`}
                      >
                        {translateStatus(order.status)}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-cocoa text-sm">
                      {t('noOrdersYet')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-sand overflow-hidden">
          <div className="px-5 py-4 border-b border-sand flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="font-serif text-lg font-bold text-espresso">{t('lowStockAlerts')}</h2>
          </div>

          <div className="divide-y divide-sand/70">
            {lowStock.map((p) => (
              <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-espresso truncate">
                    {loc(p, 'name')}
                  </div>
                  <div className="text-xs text-cocoa">{p.category ? loc(p.category, 'name') : ''}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold shrink-0">
                  {p.stock} {t('leftUnit')}
                </span>
              </div>
            ))}
            {lowStock.length === 0 && (
              <div className="p-6 text-center text-xs text-cocoa">{t('allWellStocked')}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
