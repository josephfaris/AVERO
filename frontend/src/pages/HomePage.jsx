import { ArrowRight, CheckCircle2, RefreshCw, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { cachedApiRequest } from '../lib/api';

// Product shown on the hero card. Its details come from the catalogue, so the card always matches the product page.
const HERO_PRODUCT_SLUG =
  'pi-1775-beige-hot-pink-speckled-plush-long-bathrobe-belted-shawl-collar-lounge-robe';

// "PI-1775 | Long Bathrobe – Lounge Robe" becomes "Long Bathrobe"
const shortName = (name) => name.split(' | ').pop().split(' – ')[0];

export default function HomePage() {
  const { config, categories, homeData, loading } = useStore();
  const { t, loc, formatPrice } = useLanguage();
  const { bestsellers, featured, reviews } = homeData;
  const [heroProduct, setHeroProduct] = useState(null);

  useEffect(() => {
    let active = true;
    cachedApiRequest(`/api/products/${HERO_PRODUCT_SLUG}`)
      .then((res) => {
        if (active) setHeroProduct(res.product);
      })
      .catch(() => {
        // The card stays hidden if the product was removed or the store can't be reached
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-sand/30 border-b border-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6 text-center lg:text-start">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-sand text-xs font-semibold text-terracotta shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                {t('heroBadge')}
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-espresso leading-[1.15] tracking-tight">
                {t('heroTitle1')}{' '}
                <span className="text-terracotta italic font-medium">{t('heroTitleAccent')}</span>{' '}
                {t('heroTitle2')}
              </h1>

              <p className="text-base sm:text-lg text-cocoa max-w-xl mx-auto lg:mx-0 leading-relaxed">
                {t('heroSubtitle')}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                <Link
                  to="/shop"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-terracotta text-white font-semibold text-sm hover:bg-terracotta-dark transition shadow-md"
                >
                  {t('heroCtaPrimary')}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <Link
                  to="/shop?sort=bestselling"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-xl bg-white border border-sand text-espresso font-semibold text-sm hover:bg-sand/50 transition"
                >
                  {t('heroCtaSecondary')}
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-sand max-w-md mx-auto lg:mx-0 text-start">
                <div>
                  <div className="font-serif text-xl sm:text-2xl font-bold text-espresso">
                    {t('stat1Val')}
                  </div>
                  <div className="text-xs text-cocoa">{t('stat1Lbl')}</div>
                </div>
                <div>
                  <div className="font-serif text-xl sm:text-2xl font-bold text-espresso">
                    {t('stat2Val')}
                  </div>
                  <div className="text-xs text-cocoa">{t('stat2Lbl')}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-sand aspect-[16/11] bg-sand/50">
                <img
                  src="/images/hero-banner.jpg"
                  alt={t('heroImageAlt')}
                  className="w-full h-full object-cover"
                />
                {heroProduct && (
                  <div className="absolute bottom-4 start-4 end-4 sm:end-auto sm:max-w-sm bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-sand shadow-lg">
                    <div className="flex items-center gap-3">
                      {heroProduct.images?.[0] && (
                        <img
                          src={heroProduct.images[0]}
                          alt=""
                          className="w-14 h-[72px] rounded-xl object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1 text-start">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta">
                          {t('heroCardTag')}
                        </p>
                        <p className="font-semibold text-sm text-espresso leading-snug line-clamp-2">
                          {shortName(loc(heroProduct, 'name'))}
                        </p>
                        <p className="text-xs text-cocoa mt-0.5">
                          {formatPrice(heroProduct.price)}
                          {heroProduct.stock <= 0 && (
                            <span className="font-semibold text-red-600"> • {t('soldOut')}</span>
                          )}
                        </p>
                      </div>
                      <Link
                        to={`/product/${heroProduct.slug}`}
                        className="px-3.5 py-2 rounded-xl bg-espresso text-cream text-xs font-semibold hover:bg-terracotta transition shrink-0"
                      >
                        {t('viewBtn')}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop By Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta mb-1">
              {t('catEyebrow')}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
              {t('catTitle')}
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-terracotta hover:text-terracotta-dark inline-flex items-center gap-1"
          >
            {t('browseAll')} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="group relative rounded-2xl overflow-hidden bg-white border border-sand shadow-xs hover:shadow-md transition flex flex-col"
            >
              <Link to={`/category/${cat.slug}`} className="aspect-[4/3] bg-cream overflow-hidden block">
                <img
                  src={cat.image || '/images/women-warmers.jpg'}
                  alt={loc(cat, 'name')}
                  className="w-full h-full object-cover object-top transition duration-500 group-hover:scale-105"
                />
              </Link>
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="font-serif text-xl font-bold text-espresso group-hover:text-terracotta transition block"
                  >
                    {loc(cat, 'name')}
                  </Link>
                  <p className="text-xs text-cocoa mt-1 line-clamp-2">
                    {loc(cat, 'description')}
                  </p>
                </div>
                {Array.isArray(cat.children) && cat.children.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {cat.children.map((child) => (
                      <Link
                        key={child.id}
                        to={`/category/${child.slug}`}
                        className="px-2.5 py-1 rounded-full bg-cream border border-sand text-[11px] font-semibold text-espresso hover:bg-terracotta hover:text-white hover:border-terracotta transition"
                      >
                        {loc(child, 'name')}
                      </Link>
                    ))}
                  </div>
                )}
                <Link
                  to={`/category/${cat.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta"
                >
                  {t('explore')} {cat.products_count ? `(${cat.products_count})` : ''}
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta mb-1">
              {t('bestEyebrow')}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
              {t('bestTitle')}
            </h2>
          </div>
          <Link
            to="/shop?sort=bestselling"
            className="text-sm font-semibold text-terracotta hover:text-terracotta-dark inline-flex items-center gap-1"
          >
            {t('seeAll')} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-sand/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {bestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Why Avero Strip */}
      <section className="my-12 bg-espresso text-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-white/10 text-terracotta shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{t('perk1Title')}</h3>
                <p className="text-xs sm:text-sm text-cream/70 mt-1">{t('perk1Desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-white/10 text-terracotta shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{t('perk2Title')}</h3>
                <p className="text-xs sm:text-sm text-cream/70 mt-1">{t('perk2Desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-white/10 text-terracotta shrink-0">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{t('perk3Title')}</h3>
                <p className="text-xs sm:text-sm text-cream/70 mt-1">{t('perk3Desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-white/10 text-terracotta shrink-0">
                <RefreshCw className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{t('perk4Title')}</h3>
                <p className="text-xs sm:text-sm text-cream/70 mt-1">{t('perk4Desc')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured / New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta mb-1">
              {t('featEyebrow')}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
              {t('featTitle')}
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-terracotta hover:text-terracotta-dark inline-flex items-center gap-1"
          >
            {t('shopAll')} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Bundle / Free Shipping Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="rounded-3xl bg-gradient-to-r from-terracotta to-terracotta-dark text-white p-7 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
          <div className="space-y-2 text-center md:text-start">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('bundleBadge')}
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold">
              {t('bundleTitle', { amount: formatPrice(config.free_shipping_threshold) })}
            </h2>
            <p className="text-sm sm:text-base text-white/90 max-w-xl">{t('bundleDesc')}</p>
          </div>
          <Link
            to="/shop"
            className="px-7 py-3.5 rounded-xl bg-white text-espresso font-bold text-sm hover:bg-cream transition shrink-0 shadow-sm"
          >
            {t('bundleCta')}
          </Link>
        </div>
      </section>

      {/* Customer Reviews (from Database) */}
      {reviews.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta mb-1">
              {t('reviewsEyebrow')}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
              {t('reviewsTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="bg-white rounded-2xl p-5 border border-sand flex flex-col justify-between gap-4 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${s <= review.rating ? 'fill-current' : 'text-sand'}`}
                        />
                      ))}
                    </div>
                    {review.is_verified_purchase && (
                      <span className="text-[10px] font-semibold text-sage bg-sage/10 px-2 py-0.5 rounded-full">
                        {t('verifiedBadge')}
                      </span>
                    )}
                  </div>
                  {review.title && (
                    <div className="font-semibold text-sm text-espresso mb-1">{review.title}</div>
                  )}
                  <p className="text-sm text-cocoa leading-relaxed">&ldquo;{review.comment}&rdquo;</p>
                </div>
                <div className="pt-3 border-t border-sand/60">
                  <div className="font-semibold text-sm text-espresso">{review.author_name}</div>
                  <div className="text-xs text-cocoa/75">
                    {review.author_city ? `${review.author_city} • ` : ''}
                    {review.product ? (
                      <Link
                        to={`/product/${review.product.slug}`}
                        className="hover:text-terracotta underline-offset-2 hover:underline"
                      >
                        {loc(review.product, 'name')}
                      </Link>
                    ) : (
                      'Avero'
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
