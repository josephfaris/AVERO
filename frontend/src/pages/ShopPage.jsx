import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { cachedApiRequest, peekApiCache } from '../lib/api';

export default function ShopPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();
  const { t, loc } = useLanguage();

  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const [searchInput, setSearchInput] = useState(search);

  const params = new URLSearchParams();
  if (slug) params.set('category', slug);
  if (search) params.set('search', search);
  params.set('sort', sort);
  params.set('per_page', '60');
  const productsUrl = `/api/products?${params.toString()}`;

  const [products, setProducts] = useState(() => peekApiCache(productsUrl)?.data || []);
  const [loading, setLoading] = useState(() => !peekApiCache(productsUrl));

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      // Show a list the shopper already saw right away (e.g. on back), then refresh it.
      const cached = peekApiCache(productsUrl);
      if (cached) setProducts(cached.data || []);
      setLoading(!cached);
      try {
        const res = await cachedApiRequest(productsUrl, { ttlMs: 25000 });
        if (active) {
          setProducts(res.data || []);
        }
      } catch {
        if (active && !cached) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [productsUrl]);

  let currentCategory = null;
  let activeParent = null;
  for (const cat of categories) {
    if (cat.slug === slug) {
      currentCategory = cat;
      activeParent = cat;
      break;
    }
    const child = (cat.children || []).find((c) => c.slug === slug);
    if (child) {
      currentCategory = child;
      activeParent = cat;
      break;
    }
  }

  const pageTitle = currentCategory
    ? activeParent && activeParent.id !== currentCategory.id
      ? `${loc(activeParent, 'name')} — ${loc(currentCategory, 'name')}`
      : loc(currentCategory, 'name')
    : t('shopAllTitle');

  const handleSortChange = (nextSort) => {
    const next = new URLSearchParams(searchParams);
    next.set('sort', nextSort);
    setSearchParams(next, { replace: true, state: { keepScroll: true } });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) {
      next.set('search', searchInput.trim());
    } else {
      next.delete('search');
    }
    setSearchParams(next, { state: { keepScroll: true } });
  };

  const clearSearch = () => {
    setSearchInput('');
    const next = new URLSearchParams(searchParams);
    next.delete('search');
    if (search) setSearchParams(next, { state: { keepScroll: true } });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-terracotta mb-1">
          {t('shopEyebrow')}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso">
          {pageTitle}
        </h1>
        <p className="text-sm sm:text-base text-cocoa mt-2 max-w-2xl">
          {currentCategory ? loc(currentCategory, 'description') : t('shopAllDesc')}
        </p>
      </div>

      {/* Main Category Pills */}
      <div className="space-y-2.5 mb-6">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <Link
            to="/shop"
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap border transition ${
              !slug
                ? 'bg-espresso text-cream border-espresso'
                : 'bg-white text-cocoa border-sand hover:border-espresso/40'
            }`}
          >
            {t('footerAllWarmers')}
          </Link>
          {categories.map((cat) => {
            const isSelected = activeParent?.id === cat.id;
            return (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap border transition ${
                  isSelected
                    ? 'bg-espresso text-cream border-espresso'
                    : 'bg-white text-cocoa border-sand hover:border-espresso/40'
                }`}
              >
                {loc(cat, 'name')}
              </Link>
            );
          })}
        </div>

        {/* Subcategory Pills */}
        {activeParent && Array.isArray(activeParent.children) && activeParent.children.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <Link
              to={`/category/${activeParent.slug}`}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                slug === activeParent.slug
                  ? 'bg-terracotta text-white border-terracotta'
                  : 'bg-cream text-cocoa border-sand hover:border-terracotta/50'
              }`}
            >
              {t('allInCategory', { name: loc(activeParent, 'name') })}
            </Link>
            {activeParent.children.map((child) => (
              <Link
                key={child.id}
                to={`/category/${child.slug}`}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                  slug === child.slug
                    ? 'bg-terracotta text-white border-terracotta'
                    : 'bg-cream text-cocoa border-sand hover:border-terracotta/50'
                }`}
              >
                {loc(child, 'name')}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8 bg-white p-3.5 rounded-2xl border border-sand">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-cocoa/60 absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('shopSearchPlaceholder')}
              className="w-full ps-9 pe-8 py-2 rounded-xl bg-cream border border-sand text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
            />
            {searchInput && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-cocoa/60 hover:text-espresso"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-espresso text-cream text-xs sm:text-sm font-semibold hover:bg-terracotta transition"
          >
            {t('findBtn')}
          </button>
        </form>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <span className="text-xs text-cocoa font-medium">
            {loading ? t('loadingDots') : t('itemsCount', { count: products.length })}
          </span>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-cocoa" />
            <select
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="rounded-xl border border-sand bg-cream px-3 py-2 text-xs sm:text-sm font-medium text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
            >
              <option value="newest">{t('sortNewest')}</option>
              <option value="bestselling">{t('sortBestselling')}</option>
              <option value="price_asc">{t('sortPriceAsc')}</option>
              <option value="price_desc">{t('sortPriceDesc')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-sand/50 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-3xl border border-sand p-12 text-center">
          <h2 className="font-serif text-2xl font-bold text-espresso mb-2">{t('noMatchTitle')}</h2>
          <p className="text-sm text-cocoa mb-6">{t('noMatchDesc')}</p>
          <Link
            to="/shop"
            onClick={() => setSearchInput('')}
            className="inline-block px-6 py-3 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark transition"
          >
            {t('viewAllProducts')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
