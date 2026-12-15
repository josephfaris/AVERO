import { Eye, Mail, MapPin, Phone, Search, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import {
  apiRequest,
  cachedApiRequest,
  invalidateApiCache,
  peekApiCache,
  setApiCache,
} from '../../lib/api';

function buildOrdersUrl(status, search) {
  const params = new URLSearchParams();
  if (status && status !== 'all') params.set('status', status);
  if (search) params.set('search', search);
  const qs = params.toString();
  return qs ? `/api/admin/orders?${qs}` : '/api/admin/orders';
}

const STATUSES = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-700',
};

export default function AdminOrdersPage() {
  const { t, formatPrice, translateGov, translateStatus, translateColor, translateSize } =
    useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeStatus = searchParams.get('status') || 'all';
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const ordersUrl = buildOrdersUrl(activeStatus, debouncedSearch);

  const [orders, setOrders] = useState(() => peekApiCache(ordersUrl)?.data || []);
  const [loading, setLoading] = useState(() => !peekApiCache(ordersUrl));
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const cached = peekApiCache(ordersUrl);
    if (cached) {
      setOrders(cached.data || []);
      setLoading(false);
    } else if (orders.length === 0) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    cachedApiRequest(ordersUrl, { ttlMs: 30000 })
      .then((res) => {
        if (active) setOrders(res.data || []);
      })
      .catch(() => {
        if (active && !cached) setOrders([]);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      active = false;
    };
  }, [ordersUrl]);

  const handleStatusUpdate = async (orderId, nextStatus) => {
    setUpdatingStatus(true);
    try {
      const res = await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      const updatedOrder = res.order;
      const nextOrders =
        activeStatus !== 'all' && updatedOrder.status !== activeStatus
          ? orders.filter((o) => o.id !== orderId)
          : orders.map((o) => (o.id === orderId ? updatedOrder : o));
      setOrders(nextOrders);
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(updatedOrder);
      }
      const prevCached = peekApiCache(ordersUrl);
      invalidateApiCache('/api/admin/orders');
      if (prevCached) {
        setApiCache(ordersUrl, { ...prevCached, data: nextOrders });
      }
      invalidateApiCache('/api/admin/dashboard');
      invalidateApiCache('/api/admin/products');
      invalidateApiCache('/api/home');
    } catch (err) {
      alert(err.message || 'Could not update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async (orderId) => {
    if (!window.confirm('Delete this order permanently?')) return;
    try {
      await apiRequest(`/api/admin/orders/${orderId}`, { method: 'DELETE' });
      const nextOrders = orders.filter((o) => o.id !== orderId);
      setOrders(nextOrders);
      if (selectedOrder?.id === orderId) setSelectedOrder(null);
      const prevCached = peekApiCache(ordersUrl);
      invalidateApiCache('/api/admin/orders');
      if (prevCached) {
        setApiCache(ordersUrl, { ...prevCached, data: nextOrders });
      }
      invalidateApiCache('/api/admin/dashboard');
    } catch (err) {
      alert(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
          {t('adminNavOrders')}
        </h1>
        <p className="text-sm text-cocoa mt-0.5">{t('ordersSub')}</p>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                if (st === 'all') next.delete('status');
                else next.set('status', st);
                setSearchParams(next);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize whitespace-nowrap border transition ${
                activeStatus === st
                  ? 'bg-espresso text-cream border-espresso'
                  : 'bg-white text-cocoa border-sand hover:border-espresso/40'
              }`}
            >
              {translateStatus(st)}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-cocoa/60 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchOrdersPh')}
            className="w-full ps-9 pe-3.5 py-2.5 rounded-xl border border-sand bg-white text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-sand overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-cream text-xs uppercase text-cocoa">
              <tr>
                <th className="px-4 py-3.5">Order #</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Governorate</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-sand/70 transition-opacity ${refreshing ? 'opacity-60' : ''}`}>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-cocoa">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-cocoa">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="hover:bg-cream/60 cursor-pointer transition"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-espresso">
                      {order.order_number}
                      <div className="text-[11px] font-sans font-normal text-cocoa mt-0.5">
                        {new Date(order.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-espresso">{order.customer_name}</div>
                      <div className="text-xs text-cocoa">{order.customer_phone}</div>
                    </td>
                    <td className="px-4 py-3.5 text-cocoa">{translateGov(order.governorate)}</td>
                    <td className="px-4 py-3.5 text-cocoa">
                      {order.items?.reduce((s, i) => s + i.quantity, 0) || 0} {t('itemsWord')}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-espresso">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={order.status}
                        disabled={updatingStatus}
                        onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize border-0 cursor-pointer ${
                          STATUS_BADGE[order.status] || 'bg-sand'
                        }`}
                      >
                        {STATUSES.filter((s) => s !== 'all').map((s) => (
                          <option key={s} value={s} className="bg-white text-espresso">
                            {translateStatus(s)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="p-2 rounded-lg text-cocoa hover:bg-sand/60 hover:text-espresso"
                          title="Inspect order"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(order.id)}
                          className="p-2 rounded-lg text-cocoa hover:bg-red-50 hover:text-red-600"
                          title="Delete order"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-espresso/50 backdrop-blur-xs"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative w-full max-w-2xl bg-white rounded-3xl border border-sand shadow-2xl z-10 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between sticky top-0 bg-white">
              <div>
                <div className="text-xs uppercase tracking-wider text-cocoa">Order Details</div>
                <h2 className="font-mono text-xl font-bold text-espresso">
                  {selectedOrder.order_number}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-lg text-cocoa hover:bg-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-cream p-4 rounded-2xl border border-sand">
                <div className="text-sm">
                  <span className="text-cocoa">Current Status: </span>
                  <span
                    className={`ms-1 px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                      STATUS_BADGE[selectedOrder.status]
                    }`}
                  >
                    {translateStatus(selectedOrder.status)}
                  </span>
                </div>
                <select
                  value={selectedOrder.status}
                  disabled={updatingStatus}
                  onChange={(e) => handleStatusUpdate(selectedOrder.id, e.target.value)}
                  className="rounded-xl border border-sand bg-white px-3.5 py-2 text-sm font-semibold text-espresso"
                >
                  {STATUSES.filter((s) => s !== 'all').map((s) => (
                    <option key={s} value={s}>
                      {translateStatus(s)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-2xl border border-sand space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-cocoa">
                    Customer
                  </div>
                  <div className="font-bold text-espresso">{selectedOrder.customer_name}</div>
                  <div className="flex items-center gap-2 text-cocoa">
                    <Phone className="w-3.5 h-3.5 text-terracotta" />
                    {selectedOrder.customer_phone}
                  </div>
                  <div className="flex items-center gap-2 text-cocoa">
                    <Mail className="w-3.5 h-3.5 text-terracotta" />
                    {selectedOrder.customer_email || 'No email provided'}
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-sand space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-cocoa">
                    Delivery Address
                  </div>
                  <div className="flex items-center gap-1.5 font-bold text-espresso">
                    <MapPin className="w-3.5 h-3.5 text-terracotta" />
                    {selectedOrder.governorate}
                  </div>
                  <p className="text-cocoa text-xs leading-relaxed">{selectedOrder.address}</p>
                  {selectedOrder.notes && (
                    <p className="text-xs text-terracotta font-medium">
                      Note: {selectedOrder.notes}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-cocoa mb-2">
                  Ordered Items
                </div>
                <div className="border border-sand rounded-2xl divide-y divide-sand">
                  {selectedOrder.items?.map((item) => (
                    <div key={item.id} className="p-3.5 flex items-center justify-between gap-3 text-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.product_image || '/images/wearable-blanket.jpg'}
                          alt=""
                          className="w-12 h-12 rounded-xl object-cover bg-cream border border-sand shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-espresso truncate">
                            {item.product_name}
                          </div>
                          <div className="text-xs text-cocoa">
                            {translateColor(item.color)} / {translateSize(item.size)}{' '}
                            {item.sku ? `• ${item.sku} ` : ''}&bull; {formatPrice(item.unit_price)}{' '}
                            &times; {item.quantity}
                          </div>
                        </div>
                      </div>
                      <span className="font-bold text-espresso shrink-0">
                        {formatPrice(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-cream rounded-2xl p-4 space-y-1.5 text-sm">
                <div className="flex justify-between text-cocoa">
                  <span>{t('cartSubtotal')}</span>
                  <span>{formatPrice(selectedOrder.subtotal)}</span>
                </div>
                {Number(selectedOrder.discount_amount) > 0 && (
                  <div className="flex justify-between text-sage font-semibold">
                    <span>
                      {t('discountLbl')}{' '}
                      {selectedOrder.coupon_code ? `(${selectedOrder.coupon_code})` : ''}
                    </span>
                    <span>-{formatPrice(selectedOrder.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-cocoa">
                  <span>{t('shippingLbl')}</span>
                  <span>
                    {selectedOrder.shipping_fee > 0
                      ? formatPrice(selectedOrder.shipping_fee)
                      : t('freeLbl')}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-espresso pt-2 border-t border-sand">
                  <span>{t('totalCodLbl')}</span>
                  <span className="text-terracotta">{formatPrice(selectedOrder.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
