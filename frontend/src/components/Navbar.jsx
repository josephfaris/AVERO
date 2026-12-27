import { ChevronDown, Globe, Heart, Menu, Search, ShoppingBag, Truck, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { useWishlist } from '../context/WishlistContext';
import { useScrollLock } from '../lib/useScrollLock';

export default function Navbar() {
  const { config, categories, loading } = useStore();
  const { cartCount, openCart } = useCart();
  const { wishlistCount } = useWishlist();
  const { customer } = useCustomerAuth();
  const { lang, toggleLang, t, loc, formatPrice } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const navRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useScrollLock(mobileMenuOpen);

  // Close menus/dropdowns on navigation
  useEffect(() => {
    setOpenDropdownId(null);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.key]);

  // The drawer is hidden on desktop widths, so close it when the screen grows (e.g. tablet rotation)
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e) => {
      if (e.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener('change', handleChange);
    return () => desktop.removeEventListener('change', handleChange);
  }, []);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdownId(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenDropdownId(null);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const announcement =
    lang === 'ar'
      ? config.announcement_text_ar || config.announcement_text
      : config.announcement_text;

  // Active coupons are announced automatically after the fixed text
  const couponTexts = (config.promo_coupons || []).map((c) => {
    const discount = c.type === 'percentage' ? `${Number(c.value)}%` : formatPrice(c.value);
    const min = Number(c.min_order_amount) > 0 ? formatPrice(c.min_order_amount) : '';
    if (lang === 'ar') {
      return `استخدم كود \u2068${c.code}\u2069 لخصم ${discount}${min ? ` للطلبات من ${min}` : ''}`;
    }
    return `Use ${c.code} for ${discount} off${min ? ` orders from ${min}` : ''}`;
  });
  const barText = [announcement, ...couponTexts].filter(Boolean).join(' • ');

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement Bar */}
      <div className="bg-espresso text-cream text-[11px] sm:text-xs py-2 px-4 text-center font-medium tracking-wide">
        {barText}
      </div>

      {/* Main Header */}
      <div className="bg-cream/95 backdrop-blur-md border-b border-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-2 -ms-2 rounded-lg text-espresso hover:bg-sand/60 transition"
          >
            <Menu className="w-6 h-6" />
          </button>

          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0 group">
            <span className="w-8 h-8 rounded-full bg-terracotta text-white flex items-center justify-center font-serif font-bold text-lg shadow-sm group-hover:bg-terracotta-dark transition">
              A
            </span>
            <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-espresso">
              {config.store_name || 'Avero'}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            ref={navRef}
            onMouseLeave={() => setOpenDropdownId(null)}
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-cocoa"
          >
            <Link
              to="/shop"
              onMouseEnter={() => setOpenDropdownId(null)}
              className="hover:text-terracotta transition whitespace-nowrap"
            >
              {t('navShopAll')}
            </Link>
            {loading && categories.length === 0
              ? [1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className="h-4 w-20 rounded-full bg-sand/70 animate-pulse"
                    aria-hidden="true"
                  />
                ))
              : categories.slice(0, 5).map((cat) => {
                  const hasChildren = Array.isArray(cat.children) && cat.children.length > 0;
                  if (!hasChildren) {
                    return (
                      <Link
                        key={cat.id}
                        to={`/category/${cat.slug}`}
                        onMouseEnter={() => setOpenDropdownId(null)}
                        className="hover:text-terracotta transition whitespace-nowrap"
                      >
                        {loc(cat, 'name')}
                      </Link>
                    );
                  }
                  const isOpen = openDropdownId === cat.id;
                  return (
                    <div
                      key={cat.id}
                      className="relative py-2"
                      onMouseEnter={() => setOpenDropdownId(cat.id)}
                      onMouseLeave={() => setOpenDropdownId((prev) => (prev === cat.id ? null : prev))}
                    >
                      <Link
                        to={`/category/${cat.slug}`}
                        aria-expanded={isOpen}
                        onClick={() => setOpenDropdownId(null)}
                        className={`inline-flex items-center gap-1 transition whitespace-nowrap ${
                          isOpen ? 'text-terracotta' : 'hover:text-terracotta'
                        }`}
                      >
                        {loc(cat, 'name')}
                        <ChevronDown
                          className={`w-3.5 h-3.5 opacity-70 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </Link>
                      {isOpen && (
                        <div className="absolute start-0 top-full pt-1 z-50 min-w-[180px]">
                          <div className="bg-white rounded-2xl border border-sand shadow-xl p-2 space-y-0.5">
                            <Link
                              to={`/category/${cat.slug}`}
                              onClick={() => setOpenDropdownId(null)}
                              className="block px-3.5 py-2 rounded-xl text-xs font-bold text-espresso hover:bg-cream hover:text-terracotta transition"
                            >
                              {t('allInCategory', { name: loc(cat, 'name') })}
                            </Link>
                            <div className="h-px bg-sand/70 my-1" />
                            {cat.children.map((child) => (
                              <Link
                                key={child.id}
                                to={`/category/${child.slug}`}
                                onClick={() => setOpenDropdownId(null)}
                                className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-cocoa hover:bg-cream hover:text-terracotta transition"
                              >
                                <span>{loc(child, 'name')}</span>
                                <span className="text-[11px] text-cocoa/55">
                                  {child.products_count ?? 0}
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
            <Link
              to="/track-order"
              onMouseEnter={() => setOpenDropdownId(null)}
              className="inline-flex items-center gap-1.5 hover:text-terracotta transition whitespace-nowrap"
            >
              <Truck className="w-4 h-4" />
              {t('navTrackOrder')}
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Language Switcher */}
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-sand bg-white text-xs font-bold text-espresso hover:border-terracotta hover:text-terracotta transition"
            >
              <Globe className="w-3.5 h-3.5 text-terracotta" />
              <span>{t('langSwitchLabel')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search products"
              className="p-2 rounded-full text-espresso hover:bg-sand/60 transition"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              to={customer ? '/account' : '/login'}
              aria-label={customer ? t('navMyAccount') : t('navSignIn')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold text-espresso hover:bg-sand/60 transition"
            >
              {customer?.avatar ? (
                <img
                  src={customer.avatar}
                  alt={customer.name}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover border border-sand"
                />
              ) : (
                <User className="w-4 h-4" />
              )}
              <span>{customer ? customer.name?.split(' ')[0] : t('navSignIn')}</span>
            </Link>

            <Link
              to="/wishlist"
              aria-label={t('navWishlist')}
              className="relative p-2 rounded-full text-espresso hover:bg-sand/60 transition"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-espresso text-cream text-[10px] font-bold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label="Open cart"
              className="relative p-2 rounded-full text-espresso hover:bg-sand/60 transition flex items-center gap-1.5"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -end-0.5 min-w-[20px] h-5 px-1 rounded-full bg-terracotta text-white text-[11px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-sand bg-white/95 px-4 py-3">
            <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto flex gap-2">
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="flex-1 rounded-xl border border-sand bg-cream px-4 py-2.5 text-sm text-espresso placeholder:text-cocoa/60 focus:outline-none focus:ring-2 focus:ring-terracotta/40"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-espresso text-cream text-sm font-semibold hover:bg-terracotta transition"
              >
                {t('searchBtn')}
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2.5 rounded-xl border border-sand text-cocoa hover:bg-cream transition"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-espresso/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-cream h-full shadow-2xl flex flex-col z-10">
            <div className="p-5 border-b border-sand flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-terracotta text-white flex items-center justify-center font-serif font-bold">
                  A
                </span>
                <span className="font-serif text-xl font-bold text-espresso">
                  {config.store_name || 'Avero'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-cocoa hover:bg-sand/60"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-sand space-y-3">
              <form onSubmit={handleSearchSubmit} className="flex gap-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('searchPlaceholderShort')}
                  className="flex-1 rounded-xl border border-sand bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta/40"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-terracotta text-white text-sm font-semibold"
                >
                  {t('goBtn')}
                </button>
              </form>

              <button
                type="button"
                onClick={toggleLang}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-sand bg-white text-xs font-bold text-espresso"
              >
                <Globe className="w-4 h-4 text-terracotta" />
                {t('langSwitchLabel')}
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-4 space-y-1">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-3 rounded-xl font-semibold text-espresso hover:bg-sand/60"
              >
                {t('navHome')}
              </Link>
              <Link
                to="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-3 rounded-xl font-semibold text-espresso hover:bg-sand/60"
              >
                {t('navShopAllWarmers')}
              </Link>
              <div className="pt-3 pb-1 px-3.5 text-xs font-semibold uppercase tracking-wider text-cocoa/70">
                {t('navCategories')}
              </div>
              {categories.map((cat) => (
                <div key={cat.id} className="space-y-0.5">
                  <Link
                    to={`/category/${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold text-espresso hover:bg-sand/60"
                  >
                    <span>{loc(cat, 'name')}</span>
                    <span className="text-xs font-medium text-cocoa/60">
                      {cat.products_count ?? ''}
                    </span>
                  </Link>
                  {Array.isArray(cat.children) && cat.children.length > 0 && (
                    <div className="ps-4 space-y-0.5">
                      {cat.children.map((child) => (
                        <Link
                          key={child.id}
                          to={`/category/${child.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium text-cocoa hover:bg-sand/50 hover:text-espresso"
                        >
                          <span>{loc(child, 'name')}</span>
                          <span className="text-[11px] text-cocoa/55">
                            {child.products_count ?? 0}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="pt-3 border-t border-sand mt-3 space-y-1">
                <Link
                  to={customer ? '/account' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-3 rounded-xl text-sm font-semibold text-espresso hover:bg-sand/60"
                >
                  <User className="w-4 h-4 text-terracotta" />
                  {customer
                    ? `${t('navMyAccount')} (${customer.name?.split(' ')[0]})`
                    : t('navSignInRegister')}
                </Link>
                <Link
                  to="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold text-espresso hover:bg-sand/60"
                >
                  <span className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-terracotta" />
                    {t('navWishlist')}
                  </span>
                  {wishlistCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-terracotta/15 text-terracotta text-xs font-bold">
                      {wishlistCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/track-order"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-3 rounded-xl text-sm font-semibold text-espresso hover:bg-sand/60"
                >
                  <Truck className="w-4 h-4 text-terracotta" />
                  {t('navTrackOrder')}
                </Link>
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3.5 py-2.5 rounded-xl text-xs font-medium text-cocoa/80 hover:bg-sand/60"
                >
                  {t('navAdminPanel')}
                </Link>
              </div>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
