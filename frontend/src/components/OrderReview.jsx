import { ArrowLeft, MapPin, Pencil, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

/** Last checkout step: the customer checks everything, then places the order or goes back to edit. */
export default function OrderReview({
  items,
  form,
  deliveryEstimate,
  subtotal,
  discountAmount,
  couponCode,
  couponError,
  shippingFee,
  total,
  error,
  submitting,
  onEdit,
  onConfirm,
}) {
  const { t, formatPrice, translateGov, translateColor, translateSize } = useLanguage();

  const details = [
    [t('reviewNameLbl'), form.customer_name],
    [t('reviewPhoneLbl'), form.customer_phone, true],
    [t('reviewEmailLbl'), form.customer_email, true],
    [t('reviewGovLbl'), translateGov(form.governorate)],
    [t('reviewAddressLbl'), form.address],
    [t('reviewNotesLbl'), form.notes],
    [t('estDelivery'), deliveryEstimate],
  ].filter(([, value]) => value);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <button
        type="button"
        onClick={onEdit}
        disabled={submitting}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline mb-4 disabled:opacity-50"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        {t('reviewBackBtn')}
      </button>
      <h1 className="font-serif text-3xl font-bold text-espresso mb-2">{t('reviewTitle')}</h1>
      <p className="text-sm text-cocoa mb-6">{t('reviewDesc')}</p>

      <div className="space-y-5">
        <section className="bg-white rounded-3xl border border-sand p-5 sm:p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-bold text-espresso mb-4">
            <ShoppingBag className="w-4 h-4 text-terracotta" />
            {t('reviewItemsTitle')}
          </h2>
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.key} className="flex items-center gap-3.5">
                <img
                  src={item.image}
                  alt=""
                  className="w-16 h-16 rounded-xl object-cover bg-cream border border-sand shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-espresso">{item.name}</p>
                  <p className="text-xs text-cocoa mt-0.5">
                    {translateColor(item.color)} &bull; {translateSize(item.size)}
                  </p>
                  <p className="text-xs text-cocoa mt-0.5">
                    {t('reviewQtyLbl')}: {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-bold text-espresso whitespace-nowrap">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white rounded-3xl border border-sand p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-espresso">
              <MapPin className="w-4 h-4 text-terracotta" />
              {t('deliveryInfo')}
            </h2>
            <button
              type="button"
              onClick={onEdit}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline disabled:opacity-50"
            >
              <Pencil className="w-3.5 h-3.5" />
              {t('reviewEditBtn')}
            </button>
          </div>
          <dl className="space-y-2.5 text-sm">
            {details.map(([label, value, isLtr]) => (
              <div key={label} className="grid grid-cols-3 gap-3">
                <dt className="text-cocoa">{label}</dt>
                <dd className="col-span-2 font-semibold text-espresso break-words">
                  {isLtr ? <bdi dir="ltr">{value}</bdi> : value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-white rounded-3xl border border-sand p-5 sm:p-6 shadow-xs space-y-2.5 text-sm">
          <div className="flex justify-between text-cocoa">
            <span>{t('cartSubtotal')}</span>
            <span className="font-semibold text-espresso">{formatPrice(subtotal)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-sage font-semibold">
              <span>
                {t('discountLbl')} ({couponCode})
              </span>
              <span>-{formatPrice(discountAmount)}</span>
            </div>
          )}
          {couponError && <p className="text-xs text-red-600">{couponError}</p>}
          <div className="flex justify-between text-cocoa">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-terracotta" />
              {t('shippingLbl')} ({translateGov(form.governorate)})
            </span>
            <span className="font-semibold text-espresso">
              {shippingFee === 0 ? t('freeLbl') : formatPrice(shippingFee)}
            </span>
          </div>
          <div className="border-t border-sand pt-3 flex justify-between text-base font-bold text-espresso">
            <span>{t('totalDue')}</span>
            <span className="text-terracotta text-lg">{formatPrice(total)}</span>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-cocoa pt-1">
            <ShieldCheck className="w-4 h-4 text-terracotta shrink-0" />
            {t('codTitle')}
          </p>
        </section>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row-reverse gap-3">
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="flex-1 py-4 rounded-xl bg-terracotta text-white font-bold text-sm hover:bg-terracotta-dark disabled:opacity-50 transition shadow-md"
          >
            {submitting ? t('placingOrder') : t('confirmOrderBtn', { amount: formatPrice(total) })}
          </button>
          <button
            type="button"
            onClick={onEdit}
            disabled={submitting}
            className="sm:w-44 py-4 rounded-xl bg-white border border-sand text-espresso font-semibold text-sm hover:bg-sand/40 disabled:opacity-50 transition"
          >
            {t('reviewBackBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
