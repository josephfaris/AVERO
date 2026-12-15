import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useWishlist } from '../context/WishlistContext';

export default function WishlistPage() {
  const { wishlistProducts, loading } = useWishlist();
  const { customer } = useCustomerAuth();
  const { t } = useLanguage();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-terracotta mb-1">
            Avero
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso">
            {t('wishlistTitle')}
          </h1>
          <p className="text-sm sm:text-base text-cocoa mt-1">{t('wishlistSub')}</p>
        </div>

        {!customer && wishlistProducts.length > 0 && (
          <Link
            to="/login"
            state={{ from: '/wishlist' }}
            className="text-xs font-semibold text-terracotta hover:underline"
          >
            {t('wishlistGuestHint')} &rarr;
          </Link>
        )}
      </div>

      {loading && wishlistProducts.length === 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-sand/50 animate-pulse" />
          ))}
        </div>
      ) : wishlistProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-sand p-12 text-center max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-terracotta/10 text-terracotta mx-auto flex items-center justify-center mb-4">
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-espresso mb-2">
            {t('wishlistEmptyTitle')}
          </h2>
          <p className="text-sm text-cocoa mb-6">{t('wishlistEmptyDesc')}</p>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark transition"
          >
            {t('browseWarmers')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {wishlistProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
