import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';

export default function CartDrawer() {
  const { items, subtotal, isCartOpen, closeCart, updateQuantity, removeItem } = useCart();
  const { config } = useStore();
  const { t, formatPrice, translateColor, translateSize } = useLanguage();

  if (!isCartOpen) return null;

  const threshold = Number(config.free_shipping_threshold || 2000);
  const remaining = Math.max(0, threshold - subtotal);
  const progress = Math.min(100, (subtotal / threshold) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-espresso/50 backdrop-blur-xs" onClick={closeCart} />

      <aside className="relative w-full max-w-md bg-cream h-full shadow-2xl flex flex-col z-10">
        {/* Header */}
        <div className="px-5 py-4 border-b border-sand flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-terracotta" />
            <h2 className="font-serif text-xl font-bold text-espresso">{t('cartTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="p-2 rounded-lg text-cocoa hover:bg-cream transition"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="px-5 py-3.5 bg-sand/40 border-b border-sand">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-espresso mb-2">
            <Truck className="w-4 h-4 text-terracotta shrink-0" />
            {remaining > 0 ? (
              <span>{t('cartRemaining', { amount: formatPrice(remaining) })}</span>
            ) : (
              <span className="text-sage font-semibold">{t('cartUnlocked')}</span>
            )}
          </div>
          <div className="w-full h-2 bg-sand rounded-full overflow-hidden">
            <div
              className="h-full bg-terracotta transition-all duration-300 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-full bg-sand/70 text-cocoa mx-auto flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="font-serif text-lg font-semibold text-espresso mb-1">
                {t('cartEmptyTitle')}
              </p>
              <p className="text-sm text-cocoa mb-6">{t('cartEmptyDesc')}</p>
              <Link
                to="/shop"
                onClick={closeCart}
                className="inline-block px-6 py-3 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark transition"
              >
                {t('cartExplore')}
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="flex gap-3.5 bg-white p-3.5 rounded-2xl border border-sand/80 shadow-xs"
              >
                <Link
                  to={`/product/${item.slug}`}
                  onClick={closeCart}
                  className="w-20 h-24 rounded-xl overflow-hidden bg-cream shrink-0"
                >
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="text-sm font-semibold text-espresso hover:text-terracotta line-clamp-2"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="p-1 text-cocoa/60 hover:text-red-600 transition shrink-0"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-cream border border-sand text-cocoa">
                        {translateColor(item.color)}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-cream border border-sand text-cocoa">
                        {translateSize(item.size)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center rounded-lg border border-sand bg-cream">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        className="p-1.5 text-espresso hover:bg-sand/60 rounded-s-lg"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold text-espresso">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        className="p-1.5 text-espresso hover:bg-sand/60 rounded-e-lg"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-bold text-espresso">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 bg-white border-t border-sand space-y-3">
            <div className="flex items-center justify-between text-sm text-cocoa">
              <span>{t('cartSubtotal')}</span>
              <span className="text-base font-bold text-espresso">{formatPrice(subtotal)}</span>
            </div>
            <p className="text-xs text-cocoa/80">{t('cartCodNote')}</p>
            <Link
              to="/checkout"
              onClick={closeCart}
              className="block w-full text-center py-3.5 rounded-xl bg-terracotta text-white font-semibold text-sm hover:bg-terracotta-dark transition shadow-sm"
            >
              {t('cartProceed')}
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
