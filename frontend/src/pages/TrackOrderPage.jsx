import { CheckCircle2, MessageCircle, Package, Search, Truck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { buildCustomerOrderInquiryMessage, buildWhatsAppUrl } from '../lib/whatsapp';

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { config } = useStore();
  const { lang, t, formatPrice, translateGov, translateColor, translateSize } = useLanguage();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [phone, setPhone] = useState(searchParams.get('phone') || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const STEPS = [
    { key: 'pending', label: t('stepPending') },
    { key: 'confirmed', label: t('stepConfirmed') },
    { key: 'shipped', label: t('stepShipped') },
    { key: 'delivered', label: t('stepDelivered') },
  ];

  const lookupOrder = async (num, ph) => {
    if (!num.trim() || !ph.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(
        `/api/orders/track?order_number=${encodeURIComponent(num.trim())}&phone=${encodeURIComponent(ph.trim())}`
      );
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Order not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const o = searchParams.get('order');
    const p = searchParams.get('phone');
    if (o && p) {
      lookupOrder(o, p);
    }
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    lookupOrder(orderNumber, phone);
  };

  const currentStepIndex = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-2xl bg-terracotta/15 text-terracotta mx-auto flex items-center justify-center mb-3">
          <Truck className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso">
          {t('trackTitle')}
        </h1>
        <p className="text-sm text-cocoa mt-2">{t('trackDesc')}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-sand p-5 sm:p-6 shadow-xs grid grid-cols-1 sm:grid-cols-12 gap-3 mb-8"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder={t('orderNumPh')}
          className="sm:col-span-5 rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
        />
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={t('phonePh')}
          className="sm:col-span-4 rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
        />
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-3 inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta text-white font-semibold text-sm py-3 px-4 hover:bg-terracotta-dark transition"
        >
          <Search className="w-4 h-4" />
          {loading ? t('checkingBtn') : t('trackBtn')}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 text-center">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white rounded-3xl border border-sand p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-sand">
            <div>
              <span className="text-xs uppercase tracking-wider text-cocoa">
                {t('orderNumberLbl')}
              </span>
              <h2 className="font-mono text-xl font-bold text-espresso">{order.order_number}</h2>
            </div>
            <div className="text-sm text-cocoa">
              {t('deliveringTo')}{' '}
              <strong className="text-espresso">{translateGov(order.governorate)}</strong>
            </div>
          </div>

          {order.status === 'cancelled' ? (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-700 text-sm">
              <XCircle className="w-5 h-5 shrink-0" />
              {t('orderCancelledMsg')}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STEPS.map((step, idx) => {
                const completed = idx <= currentStepIndex;
                return (
                  <div
                    key={step.key}
                    className={`p-3.5 rounded-2xl border text-center transition ${
                      completed
                        ? 'bg-sage/10 border-sage text-espresso'
                        : 'bg-cream/60 border-sand text-cocoa/60'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-5 h-5 mx-auto mb-1.5 ${
                        completed ? 'text-sage' : 'text-cocoa/35'
                      }`}
                    />
                    <div className="text-xs font-semibold">{step.label}</div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cocoa flex items-center gap-1.5">
              <Package className="w-4 h-4 text-terracotta" />
              {t('itemsInOrder')}
            </h3>
            {order.items?.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-2 border-b border-sand/60 last:border-0 text-sm"
              >
                <div>
                  <span className="font-semibold text-espresso">{item.product_name}</span>
                  <span className="text-xs text-cocoa ms-2">
                    {translateColor(item.color)} / {translateSize(item.size)}{' '}
                    {item.sku ? `(${item.sku}) ` : ''}&times; {item.quantity}
                  </span>
                </div>
                <span className="font-semibold text-espresso">{formatPrice(item.line_total)}</span>
              </div>
            ))}
          </div>

          <div className="bg-cream rounded-2xl p-4 space-y-1.5 text-sm">
            {Number(order.discount_amount) > 0 && (
              <div className="flex items-center justify-between text-sage font-semibold">
                <span>
                  {t('discountLbl')} {order.coupon_code ? `(${order.coupon_code})` : ''}
                </span>
                <span>-{formatPrice(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between font-bold text-espresso text-base">
              <span>{t('totalCodLbl')}</span>
              <span className="text-terracotta">{formatPrice(order.total)}</span>
            </div>
          </div>

          {buildWhatsAppUrl(
            config.whatsapp_number,
            buildCustomerOrderInquiryMessage(order, lang)
          ) && (
            <div className="flex justify-end">
              <a
                href={buildWhatsAppUrl(
                  config.whatsapp_number,
                  buildCustomerOrderInquiryMessage(order, lang)
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
              >
                <MessageCircle className="w-4 h-4" />
                {t('whatsappSupportOrder')}
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
