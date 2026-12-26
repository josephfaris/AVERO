import { CheckCircle2, ChevronDown, Copy, MapPin, MessageCircle, ShieldCheck, ShoppingBag, Tag, Truck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import OrderReview from '../components/OrderReview';
import { useCart } from '../context/CartContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { EGYPT_GOVERNORATES, apiRequest } from '../lib/api';
import { buildCustomerOrderInquiryMessage, buildWhatsAppUrl } from '../lib/whatsapp';

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { config, shippingZones } = useStore();
  const { customer } = useCustomerAuth();
  const { lang, t, formatPrice, translateGov, translateColor, translateSize } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const phoneRef = useRef(null);

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [saveAddress, setSaveAddress] = useState(true);

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    governorate: '',
    address: '',
    notes: '',
  });

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [reviewedForm, setReviewedForm] = useState(null);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [copied, setCopied] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  useEffect(() => {
    if (!customer) return;
    setForm((prev) => ({
      ...prev,
      customer_name: prev.customer_name || customer.name || '',
      customer_phone: prev.customer_phone || customer.phone || '',
      customer_email: prev.customer_email || customer.email || '',
    }));

    apiRequest('/api/customer/addresses')
      .then((list) => {
        if (!Array.isArray(list) || list.length === 0) return;
        setSavedAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
          setForm((prev) => ({
            ...prev,
            customer_name: def.recipient_name || prev.customer_name,
            customer_phone: def.phone || prev.customer_phone,
            governorate: def.governorate || prev.governorate,
            address: def.address || prev.address,
          }));
          setSaveAddress(false);
        }
      })
      .catch(() => {});
  }, [customer]);

  useEffect(() => {
    if (!appliedCoupon) return;
    apiRequest('/api/coupons/validate', {
      method: 'POST',
      body: { code: appliedCoupon.code, subtotal },
    })
      .then((res) => {
        setDiscountAmount(Number(res.discount_amount || 0));
        setCouponError('');
      })
      .catch((err) => {
        setAppliedCoupon(null);
        setDiscountAmount(0);
        setCouponError(err.message || 'Promo code is no longer valid for this subtotal.');
      });
  }, [subtotal, appliedCoupon]);

  // The review step has its own history entry, so the browser's back button returns to the form.
  // It only shows for the exact details that were submitted, never after a refresh or an edit.
  const reviewing = location.state?.step === 'review' && reviewedForm === form;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [reviewing, createdOrder]);

  useEffect(() => {
    if (
      form.governorate &&
      Array.isArray(shippingZones) &&
      shippingZones.length > 0 &&
      !shippingZones.some((z) => z.governorate === form.governorate)
    ) {
      setForm((prev) => ({ ...prev, governorate: '' }));
    }
  }, [shippingZones, form.governorate]);

  const selectedZone = Array.isArray(shippingZones)
    ? shippingZones.find((z) => z.governorate === form.governorate) || null
    : null;
  const estimatedDeliveryText = selectedZone
    ? lang === 'ar'
      ? selectedZone.estimated_days_ar || selectedZone.estimated_days
      : selectedZone.estimated_days
    : '';

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const threshold = Number(config.free_shipping_threshold || 2000);
  const baseShipping = selectedZone
    ? Number(selectedZone.shipping_fee)
    : Number(config.shipping_fee || 85);
  const shippingFee =
    discountedSubtotal >= threshold ? 0 : form.governorate ? baseShipping : null;
  const shippingText =
    shippingFee === null
      ? t('shippingPending')
      : shippingFee === 0
        ? t('freeLbl')
        : formatPrice(shippingFee);
  const total = discountedSubtotal + (shippingFee ?? 0);

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr.id);
    setForm((prev) => ({
      ...prev,
      customer_name: addr.recipient_name,
      customer_phone: addr.phone,
      governorate: addr.governorate,
      address: addr.address,
    }));
    setSaveAddress(false);
  };

  const handleApplyCoupon = async (e) => {
    e?.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await apiRequest('/api/coupons/validate', {
        method: 'POST',
        body: { code, subtotal },
      });
      setAppliedCoupon(res.coupon);
      setDiscountAmount(Number(res.discount_amount || 0));
      setCouponInput(res.coupon.code);
    } catch (err) {
      setAppliedCoupon(null);
      setDiscountAmount(0);
      setCouponError(err.message || 'Invalid promo code.');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponInput('');
    setCouponError('');
  };

  const handleReview = (e) => {
    e.preventDefault();
    // Same rule as the API. \p{Nd} also counts Arabic digits (٠١٠...).
    const digits = form.customer_phone.match(/\p{Nd}/gu)?.length || 0;
    if (digits < 10 || digits > 15) {
      setPhoneError(t('phoneInvalid'));
      phoneRef.current?.focus();
      return;
    }
    setError('');
    setReviewedForm(form);
    navigate('/checkout', { state: { step: 'review' } });
  };

  const handlePlaceOrder = async () => {
    if (items.length === 0 || submitting) return;

    setSubmitting(true);
    setError('');
    try {
      const payload = {
        ...form,
        payment_method: 'cod',
        coupon_code: appliedCoupon?.code || null,
        save_address: Boolean(customer && saveAddress),
        items: items.map((item) => ({
          product_id: item.product_id,
          variant_id: item.variant_id || null,
          quantity: item.quantity,
          color: item.color,
          size: item.size,
        })),
      };
      const res = await apiRequest('/api/orders', {
        method: 'POST',
        body: payload,
      });
      setCreatedOrder(res.order);
      clearCart();
    } catch (err) {
      setError(err.message || 'Could not place your order. Please verify your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyOrderNumber = () => {
    if (!createdOrder?.order_number) return;
    navigator.clipboard?.writeText(createdOrder.order_number);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (createdOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white rounded-3xl border border-sand p-6 sm:p-10 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-sage/15 text-sage mx-auto flex items-center justify-center mb-5">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-terracotta mb-1">
            {t('orderReceived')}
          </p>
          <h1 className="font-serif text-3xl font-bold text-espresso mb-2">
            {t('thankYouName', { name: createdOrder.customer_name })}
          </h1>
          <p className="text-sm text-cocoa mb-6">{t('orderReceivedDesc')}</p>

          <div className="inline-flex items-center gap-3 bg-cream border border-sand rounded-2xl px-5 py-3 mb-8">
            <div className="text-start">
              <div className="text-[11px] uppercase tracking-wider text-cocoa">
                {t('orderNumberLbl')}
              </div>
              <div className="font-mono font-bold text-lg text-espresso">
                {createdOrder.order_number}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyOrderNumber}
              className="p-2 rounded-lg bg-white border border-sand text-cocoa hover:text-espresso"
              title="Copy order number"
            >
              <Copy className="w-4 h-4" />
            </button>
            {copied && <span className="text-xs font-semibold text-sage">{t('copiedLbl')}</span>}
          </div>

          <div className="bg-cream/60 rounded-2xl border border-sand p-5 text-start space-y-3 mb-8">
            <div className="text-xs font-semibold uppercase tracking-wider text-cocoa">
              {t('orderSummary')}
            </div>
            {createdOrder.items?.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold text-espresso">{item.product_name}</span>
                  <span className="text-cocoa text-xs ms-1.5">
                    ({translateColor(item.color)} / {translateSize(item.size)}) &times;{' '}
                    {item.quantity}
                  </span>
                </div>
                <span className="font-semibold text-espresso">{formatPrice(item.line_total)}</span>
              </div>
            ))}
            {Number(createdOrder.discount_amount) > 0 && (
              <div className="border-t border-sand pt-3 flex items-center justify-between text-sm text-sage font-semibold">
                <span>
                  {t('discountLbl')}{' '}
                  {createdOrder.coupon_code ? `(${createdOrder.coupon_code})` : ''}
                </span>
                <span>-{formatPrice(createdOrder.discount_amount)}</span>
              </div>
            )}
            <div className="border-t border-sand pt-3 flex items-center justify-between text-sm text-cocoa">
              <span>
                {t('shippingLbl')} ({translateGov(createdOrder.governorate)})
              </span>
              <span>
                {createdOrder.shipping_fee > 0
                  ? formatPrice(createdOrder.shipping_fee)
                  : t('freeLbl')}
              </span>
            </div>
            <div className="flex items-center justify-between text-base font-bold text-espresso">
              <span>{t('totalCodLbl')}</span>
              <span className="text-terracotta">{formatPrice(createdOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 justify-center">
            {buildWhatsAppUrl(
              config.whatsapp_number,
              buildCustomerOrderInquiryMessage(createdOrder, lang)
            ) && (
              <a
                href={buildWhatsAppUrl(
                  config.whatsapp_number,
                  buildCustomerOrderInquiryMessage(createdOrder, lang)
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 transition"
              >
                <MessageCircle className="w-4 h-4" />
                {t('confirmViaWhatsapp')}
              </a>
            )}
            <Link
              to={`/track-order?order=${encodeURIComponent(createdOrder.order_number)}&phone=${encodeURIComponent(createdOrder.customer_phone)}`}
              className="px-6 py-3.5 rounded-xl bg-espresso text-cream font-semibold text-sm hover:bg-terracotta transition"
            >
              {t('trackOrderStatus')}
            </Link>
            {customer && (
              <Link
                to="/account"
                className="px-6 py-3.5 rounded-xl bg-white border border-sand text-espresso font-semibold text-sm hover:bg-sand/40 transition"
              >
                {t('myOrdersTab')}
              </Link>
            )}
            <Link
              to="/shop"
              className="px-6 py-3.5 rounded-xl bg-cream border border-sand text-espresso font-semibold text-sm hover:bg-sand/60 transition"
            >
              {t('continueShopping')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-sand/70 text-cocoa mx-auto flex items-center justify-center mb-4">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-espresso mb-2">{t('cartEmptyTitle')}</h1>
        <p className="text-sm text-cocoa mb-6">{t('bagEmptyCheckout')}</p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-xl bg-terracotta text-white text-sm font-semibold"
        >
          {t('browseWarmers')}
        </Link>
      </div>
    );
  }

  if (reviewing) {
    return (
      <OrderReview
        items={items}
        form={form}
        deliveryEstimate={estimatedDeliveryText}
        subtotal={subtotal}
        discountAmount={discountAmount}
        couponCode={appliedCoupon?.code}
        couponError={couponError}
        shippingFee={shippingFee}
        total={total}
        error={error}
        submitting={submitting}
        onEdit={() => navigate(-1)}
        onConfirm={handlePlaceOrder}
      />
    );
  }

  const couponBox = (
    <div className="space-y-2 pt-3 border-t border-sand">
      <div className="text-xs font-semibold uppercase tracking-wider text-cocoa flex items-center gap-1.5">
        <Tag className="w-3.5 h-3.5 text-terracotta" />
        {t('promoCodeLbl')}
      </div>
      {appliedCoupon ? (
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-sage/10 border border-sage/30 text-xs">
          <div>
            <span className="font-mono font-bold text-sage">{appliedCoupon.code}</span>
            <span className="text-espresso ms-2">(-{formatPrice(discountAmount)})</span>
          </div>
          <button
            type="button"
            onClick={removeCoupon}
            className="text-cocoa hover:text-red-600 p-1"
            title="Remove promo code"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            placeholder="WARM15"
            className="flex-1 rounded-xl border border-sand bg-cream px-3 py-2 text-xs font-mono uppercase text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
          <button
            type="button"
            disabled={applyingCoupon || !couponInput.trim()}
            onClick={handleApplyCoupon}
            className="px-4 py-2 rounded-xl bg-espresso text-cream text-xs font-semibold hover:bg-terracotta disabled:opacity-40 transition"
          >
            {applyingCoupon ? '...' : t('applyBtn')}
          </button>
        </div>
      )}
      {couponError && <p className="text-xs text-red-600">{couponError}</p>}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-terracotta mb-1">
            {t('fastCod')}
          </p>
          <h1 className="font-serif text-3xl font-bold text-espresso">{t('checkoutTitle')}</h1>
        </div>
        {!customer && (
          <Link
            to="/login"
            state={{ from: '/checkout' }}
            className="text-xs font-semibold text-terracotta hover:underline"
          >
            {t('signInSavedAddr')} &rarr;
          </Link>
        )}
      </div>

      {/* Mobile Collapsible Summary */}
      <div className="lg:hidden mb-6 bg-white rounded-2xl border border-sand overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((o) => !o)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-espresso"
        >
          <span className="inline-flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-terracotta" />
            {t('orderSummary')} ({items.reduce((s, i) => s + i.quantity, 0)} {t('itemsWord')})
            <ChevronDown
              className={`w-4 h-4 transition-transform ${mobileSummaryOpen ? 'rotate-180' : ''}`}
            />
          </span>
          <span className="font-bold text-terracotta">{formatPrice(total)}</span>
        </button>

        {mobileSummaryOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-sand space-y-3">
            {items.map((item) => (
              <div key={item.key} className="flex items-center justify-between text-xs">
                <span className="text-espresso">
                  {item.name} ({translateColor(item.color)}, {translateSize(item.size)}) &times;{' '}
                  {item.quantity}
                </span>
                <span className="font-semibold">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
            {couponBox}
            {discountAmount > 0 && (
              <div className="flex justify-between text-xs text-sage font-semibold">
                <span>{t('discountLbl')}</span>
                <span>-{formatPrice(discountAmount)}</span>
              </div>
            )}
            <div className="border-t border-sand pt-2 flex justify-between text-xs text-cocoa">
              <span>{t('shippingLbl')}</span>
              <span>{shippingText}</span>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form */}
        <form
          onSubmit={handleReview}
          className="lg:col-span-7 bg-white rounded-3xl border border-sand p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <h2 className="font-serif text-xl font-bold text-espresso">{t('deliveryInfo')}</h2>

          {savedAddresses.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-cocoa flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-terracotta" />
                {t('savedAddressesLbl')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => handleSelectSavedAddress(addr)}
                    className={`text-start p-3 rounded-2xl border transition ${
                      selectedAddressId === addr.id
                        ? 'border-terracotta bg-terracotta/5 ring-2 ring-terracotta/20'
                        : 'border-sand bg-cream/60 hover:border-espresso/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-espresso">{addr.label}</span>
                      {addr.is_default && (
                        <span className="text-[10px] font-semibold text-sage bg-sage/10 px-2 py-0.5 rounded-full">
                          {t('defaultBadge')}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-cocoa truncate mt-1">
                      {translateGov(addr.governorate)} — {addr.address}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
                {t('fullNameLbl')}
              </label>
              <input
                type="text"
                required
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
                {t('mobileReqLbl')}
              </label>
              <input
                ref={phoneRef}
                type="tel"
                required
                value={form.customer_phone}
                onChange={(e) => {
                  setPhoneError('');
                  setForm({ ...form, customer_phone: e.target.value });
                }}
                aria-invalid={Boolean(phoneError)}
                placeholder="01012345678"
                className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
              />
              {phoneError && <p className="text-xs text-red-600 mt-1">{phoneError}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
                {t('emailOptLbl')}
              </label>
              <input
                type="email"
                value={form.customer_email}
                onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
                {t('governorateLbl')}
              </label>
              <select
                required
                value={form.governorate}
                onChange={(e) => setForm({ ...form, governorate: e.target.value })}
                className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
              >
                <option value="" disabled>
                  {t('chooseGovernorate')}
                </option>
                {Array.isArray(shippingZones) && shippingZones.length > 0
                  ? shippingZones.map((zone) => (
                      <option key={zone.governorate} value={zone.governorate}>
                        {lang === 'ar' ? zone.name_ar : zone.governorate}
                      </option>
                    ))
                  : EGYPT_GOVERNORATES.map((gov) => (
                      <option key={gov} value={gov}>
                        {translateGov(gov)}
                      </option>
                    ))}
              </select>
              {estimatedDeliveryText && (
                <p className="text-[11px] text-cocoa mt-1">
                  {t('estDelivery')}: <strong className="text-espresso">{estimatedDeliveryText}</strong>
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
              {t('streetAddressLbl')}
            </label>
            <textarea
              required
              rows={3}
              value={form.address}
              onChange={(e) => {
                setSelectedAddressId(null);
                setForm({ ...form, address: e.target.value });
              }}
              placeholder={t('streetAddressPh')}
              className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
            />
          </div>

          {customer && !selectedAddressId && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-espresso cursor-pointer">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="rounded text-terracotta"
              />
              {t('saveAddrCheckbox')}
            </label>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
              {t('deliveryNotesLbl')}
            </label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder={t('deliveryNotesPh')}
              className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
            />
          </div>

          {/* Payment Method */}
          <div className="pt-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-cocoa mb-2">
              {t('paymentMethodLbl')}
            </div>
            <div className="flex items-center justify-between p-4 rounded-2xl border-2 border-terracotta bg-terracotta/5">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-terracotta" />
                <div>
                  <div className="text-sm font-bold text-espresso">{t('codTitle')}</div>
                  <div className="text-xs text-cocoa">{t('codDesc')}</div>
                </div>
              </div>
              <span className="w-4 h-4 rounded-full bg-terracotta ring-4 ring-terracotta/20" />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 rounded-xl bg-terracotta text-white font-bold text-sm hover:bg-terracotta-dark transition shadow-md"
          >
            {t('reviewOrderBtn')}
          </button>
        </form>

        {/* Desktop Order Summary */}
        <aside className="hidden lg:block lg:col-span-5">
          <div className="bg-white rounded-3xl border border-sand p-6 space-y-5 sticky top-24 shadow-xs">
            <h2 className="font-serif text-xl font-bold text-espresso">{t('orderSummary')}</h2>

            <div className="space-y-4 max-h-80 overflow-y-auto pe-1">
              {items.map((item) => (
                <div key={item.key} className="flex items-center gap-3.5">
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-cream border border-sand shrink-0">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    <span className="absolute -top-1.5 -end-1.5 w-5 h-5 rounded-full bg-espresso text-white text-[11px] font-bold flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-espresso truncate">{item.name}</p>
                    <p className="text-xs text-cocoa">
                      {translateColor(item.color)} &bull; {translateSize(item.size)}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-espresso">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {couponBox}

            <div className="border-t border-sand pt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-cocoa">
                <span>{t('cartSubtotal')}</span>
                <span className="font-semibold text-espresso">{formatPrice(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-sage font-semibold">
                  <span>
                    {t('discountLbl')} ({appliedCoupon?.code})
                  </span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-cocoa">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-terracotta" />
                  {t('shippingLbl')}
                  {form.governorate &&
                    ` (${translateGov(form.governorate)}${estimatedDeliveryText ? ` • ${estimatedDeliveryText}` : ''})`}
                </span>
                <span className="font-semibold text-sage">
                  {shippingText}
                </span>
              </div>
              <div className="border-t border-sand pt-3 flex justify-between text-base font-bold text-espresso">
                <span>{t('totalDue')}</span>
                <span className="text-terracotta text-lg">{formatPrice(total)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
