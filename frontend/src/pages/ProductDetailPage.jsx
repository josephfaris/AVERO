import { Bell, Check, ChevronDown, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useWishlist } from '../context/WishlistContext';
import { apiRequest, cachedApiRequest, invalidateApiCache } from '../lib/api';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { customer } = useCustomerAuth();
  const { isWished, toggleWishlist } = useWishlist();
  const { t, loc, formatPrice, translateColor, translateSize } = useLanguage();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewSummary, setReviewSummary] = useState({ average: 5, total: 0, breakdown: {} });
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState('description');

  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    author_name: '',
    author_city: '',
    title: '',
    comment: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  const [notifyContact, setNotifyContact] = useState('');
  const [notifyName, setNotifyName] = useState('');
  const [notifySaving, setNotifySaving] = useState(false);
  const [notifySuccess, setNotifySuccess] = useState('');
  const [notifyError, setNotifyError] = useState('');

  const handleNotifySubmit = async (e) => {
    e.preventDefault();
    if (!notifyContact.trim()) return;
    setNotifySaving(true);
    setNotifyError('');
    setNotifySuccess('');
    try {
      const res = await apiRequest(`/api/products/${slug}/notify`, {
        method: 'POST',
        body: {
          contact: notifyContact.trim(),
          customer_name: notifyName.trim() || undefined,
          variant_id: activeVariant?.id || undefined,
          size: selectedSize || undefined,
        },
      });
      setNotifySuccess(res.message || 'We will notify you when back in stock!');
      setNotifyContact('');
      setNotifyName('');
    } catch (err) {
      setNotifyError(err.message || 'Could not save your request.');
    } finally {
      setNotifySaving(false);
    }
  };

  useEffect(() => {
    if (customer && !reviewForm.author_name) {
      setReviewForm((prev) => ({ ...prev, author_name: customer.name || '' }));
    }
  }, [customer, reviewForm.author_name]);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      try {
        const res = await cachedApiRequest(`/api/products/${slug}`, { ttlMs: 25000 });
        if (!active) return;
        const p = res.product;
        setProduct(p);
        setRelated(res.related || []);
        setReviews(res.reviews || []);
        setReviewSummary(
          res.review_summary || {
            average: p?.rating || 0,
            total: p?.reviews_count || 0,
            breakdown: {},
          }
        );
        setActiveImage(0);
        setQuantity(1);

        const variants = Array.isArray(p?.variants) ? p.variants : [];
        const firstInStock = variants.find((v) => v.is_active !== false && v.stock > 0) || variants[0];
        setSelectedColor(firstInStock?.color || p?.colors?.[0]?.name || 'Default');
        setSelectedSize(firstInStock?.size || p?.sizes?.[0] || 'One Size');
      } catch {
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => {
      active = false;
    };
  }, [slug]);

  const variants = useMemo(() => (Array.isArray(product?.variants) ? product.variants : []), [product]);

  const colorImageMap = useMemo(() => {
    const map = new Map();
    for (const v of variants) {
      if (v.color && v.image_url && !map.has(v.color)) {
        map.set(v.color, v.image_url);
      }
    }
    if (Array.isArray(product?.colors)) {
      product.colors.forEach((c) => {
        if (c?.name && c?.image_url && !map.has(c.name)) {
          map.set(c.name, c.image_url);
        }
      });
    }
    return map;
  }, [product, variants]);

  const galleryImages = useMemo(() => {
    const list = product?.images?.length ? [...product.images] : ['/images/women-warmers.jpg'];
    const seen = new Set(list);
    for (const imgUrl of colorImageMap.values()) {
      if (imgUrl && !seen.has(imgUrl)) {
        seen.add(imgUrl);
        list.push(imgUrl);
      }
    }
    return list;
  }, [product, colorImageMap]);

  useEffect(() => {
    if (!selectedColor || galleryImages.length === 0) return;
    // A color without its own photo goes back to the main photo, not the last color viewed
    const idx = galleryImages.indexOf(colorImageMap.get(selectedColor));
    setActiveImage(Math.max(idx, 0));
  }, [selectedColor, colorImageMap, galleryImages]);

  const activeVariant = useMemo(() => {
    if (variants.length === 0) return null;
    return (
      variants.find((v) => v.color === selectedColor && v.size === selectedSize) ||
      variants.find((v) => v.color === selectedColor) ||
      variants[0]
    );
  }, [variants, selectedColor, selectedSize]);

  const effectiveStock = activeVariant ? Number(activeVariant.stock ?? 0) : Number(product?.stock ?? 0);
  const effectivePrice =
    activeVariant?.price_override != null
      ? Number(activeVariant.price_override)
      : Number(product?.price ?? 0);

  useEffect(() => {
    if (effectiveStock > 0 && quantity > effectiveStock) {
      setQuantity(effectiveStock);
    } else if (effectiveStock === 0) {
      setQuantity(1);
    }
  }, [effectiveStock, quantity]);

  const isSizeAvailableForColor = (size) => {
    if (variants.length === 0) return Number(product?.stock ?? 0) > 0;
    const match = variants.find((v) => v.color === selectedColor && v.size === size);
    return match ? Number(match.stock ?? 0) > 0 && match.is_active !== false : true;
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="aspect-square rounded-3xl bg-sand/50 animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 bg-sand/50 rounded-xl animate-pulse" />
            <div className="h-6 w-1/3 bg-sand/50 rounded-xl animate-pulse" />
            <div className="h-32 bg-sand/50 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-espresso mb-3">{t('productNotFound')}</h1>
        <p className="text-cocoa mb-6">{t('productNotFoundDesc')}</p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-xl bg-terracotta text-white text-sm font-semibold"
        >
          {t('backToShop')}
        </Link>
      </div>
    );
  }

  const productName = loc(product, 'name');
  const productSubtitle = loc(product, 'subtitle');
  const productDescription = loc(product, 'description');
  const productFabricCare = loc(product, 'fabric_care');
  const images = galleryImages;
  const selectedColorMeta = Array.isArray(product.colors)
    ? product.colors.find((c) => c.name === selectedColor)
    : null;
  const selectedColorHasPhoto = colorImageMap.has(selectedColor);
  const hasDiscount =
    product.compare_at_price && Number(product.compare_at_price) > effectivePrice;
  const savings = hasDiscount ? Number(product.compare_at_price) - effectivePrice : 0;

  const handleAdd = () => {
    addToCart(
      { ...product, name: productName },
      {
        color: selectedColor,
        size: selectedSize,
        quantity,
        variant: activeVariant,
      }
    );
  };

  const handleBuyNow = () => {
    addToCart(
      { ...product, name: productName },
      {
        color: selectedColor,
        size: selectedSize,
        quantity,
        variant: activeVariant,
        openDrawer: false,
      }
    );
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    setReviewError('');
    setReviewSuccess('');
    try {
      const res = await apiRequest(`/api/products/${slug}/reviews`, {
        method: 'POST',
        body: {
          ...reviewForm,
          author_name: reviewForm.author_name || customer?.name || '',
        },
      });
      if (!res.pending_approval) {
        setReviews((prev) => [res.review, ...prev]);
      }
      setReviewSummary(res.summary);
      setProduct((prev) => ({
        ...prev,
        rating: res.rating,
        reviews_count: res.reviews_count,
      }));
      setReviewForm((prev) => ({
        ...prev,
        rating: 5,
        title: '',
        comment: '',
      }));
      setReviewSuccess(res.pending_approval ? t('reviewPending') : t('reviewSuccess'));
      invalidateApiCache(`/api/products/${slug}`);
      invalidateApiCache('/api/home');
    } catch (err) {
      setReviewError(err.message || 'Could not submit your review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 pb-24 md:pb-12">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-cocoa mb-6">
        <Link to="/" className="hover:text-terracotta">
          {t('navHome')}
        </Link>
        <span>/</span>
        {product.category?.parent && (
          <>
            <Link to={`/category/${product.category.parent.slug}`} className="hover:text-terracotta">
              {loc(product.category.parent, 'name')}
            </Link>
            <span>/</span>
          </>
        )}
        {product.category && (
          <>
            <Link to={`/category/${product.category.slug}`} className="hover:text-terracotta">
              {loc(product.category, 'name')}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-espresso font-medium truncate">{productName}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-square rounded-3xl overflow-hidden bg-white border border-sand shadow-sm">
            <img
              key={images[activeImage] || images[0]}
              src={images[activeImage] || images[0]}
              alt={`${productName}${selectedColor && selectedColor !== 'Default' ? ` - ${translateColor(selectedColor)}` : ''}`}
              className="w-full h-full object-cover object-top transition-opacity duration-200"
            />
            {effectiveStock <= 0 && (
              <div className="absolute top-4 start-4">
                <span className="px-4 py-1.5 rounded-full bg-espresso text-cream text-xs font-bold shadow-md">
                  {t('outOfStock')}
                </span>
              </div>
            )}
            {selectedColorMeta && Array.isArray(product.colors) && product.colors.length > 1 && (
              <div className="absolute bottom-3 start-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-xs border border-sand shadow-xs text-xs font-semibold text-espresso">
                <span
                  className="w-3 h-3 rounded-full border border-espresso/25 shrink-0"
                  style={{ backgroundColor: selectedColorMeta.hex || '#C45D3E' }}
                />
                <span>
                  {selectedColorHasPhoto
                    ? translateColor(selectedColorMeta.name)
                    : t('colorPhotoMissing', { color: translateColor(selectedColorMeta.name) })}
                </span>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto no-scrollbar">
              {images.map((img, idx) => {
                const matchedColor = Array.from(colorImageMap.entries()).find(
                  ([, url]) => url === img
                )?.[0];
                return (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    title={matchedColor ? translateColor(matchedColor) : ''}
                    onClick={() => {
                      setActiveImage(idx);
                      if (matchedColor) setSelectedColor(matchedColor);
                    }}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                      activeImage === idx
                        ? 'border-terracotta shadow-sm'
                        : 'border-sand opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover object-top" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {product.reviews_count > 0 && (
                <button
                  type="button"
                  onClick={() => document.getElementById('reviews')?.scrollIntoView()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-espresso bg-white px-2.5 py-1 rounded-full border border-sand hover:border-terracotta transition"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {Number(product.rating).toFixed(1)} ({product.reviews_count}{' '}
                  {t('reviewsWord')})
                </button>
              )}
              {effectiveStock > 0 ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-sage bg-sage/10 px-2.5 py-1 rounded-full">
                  <Check className="w-3.5 h-3.5" />
                  {effectiveStock <= 5
                    ? t('onlyLeft', { count: effectiveStock })
                    : t('inStockCount', { count: effectiveStock })}
                </span>
              ) : (
                <span className="text-xs font-semibold text-red-600 bg-red-50 px-2.5 py-1 rounded-full">
                  {t('outOfStockOpt')}
                </span>
              )}
              {activeVariant?.sku && (
                <span className="text-[11px] font-mono text-cocoa/80 bg-sand/50 px-2.5 py-1 rounded-full">
                  SKU: {activeVariant.sku}
                </span>
              )}
            </div>

            <h1 className="font-serif text-2xl sm:text-4xl font-bold text-espresso leading-tight">
              {productName}
            </h1>
            {productSubtitle && (
              <p className="text-sm sm:text-base text-cocoa mt-2">{productSubtitle}</p>
            )}
          </div>

          {/* Pricing */}
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-bold text-espresso">
              {formatPrice(effectivePrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-lg text-cocoa/60 line-through">
                  {formatPrice(product.compare_at_price)}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-terracotta/15 text-terracotta text-xs font-bold">
                  {t('saveAmount', { amount: formatPrice(savings) })}
                </span>
              </>
            )}
          </div>

          {/* Color Selector */}
          {Array.isArray(product.colors) && product.colors.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-cocoa mb-2.5">
                {t('colorLbl')}:{' '}
                <span className="text-espresso">{translateColor(selectedColor)}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => {
                  const isSelected = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition ${
                        isSelected
                          ? 'border-terracotta bg-white text-espresso ring-2 ring-terracotta/25'
                          : 'border-sand bg-white/60 text-cocoa hover:border-espresso/40'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-espresso/20"
                        style={{ backgroundColor: c.hex || '#C45D3E' }}
                      />
                      {translateColor(c.name)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {Array.isArray(product.sizes) && product.sizes.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-cocoa mb-2.5">
                {t('sizeLbl')}: <span className="text-espresso">{translateSize(selectedSize)}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const isSelected = selectedSize === size;
                  const available = isSizeAvailableForColor(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition ${
                        isSelected
                          ? 'bg-espresso text-cream border-espresso'
                          : available
                            ? 'bg-white text-espresso border-sand hover:border-espresso/40'
                            : 'bg-sand/30 text-cocoa/50 border-sand line-through'
                      }`}
                    >
                      {translateSize(size)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-sand bg-white">
                <button
                  type="button"
                  disabled={effectiveStock <= 0}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 text-espresso hover:bg-cream rounded-s-xl disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-bold text-espresso">{quantity}</span>
                <button
                  type="button"
                  disabled={effectiveStock <= 0 || quantity >= effectiveStock}
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, effectiveStock), q + 1))}
                  className="p-3 text-espresso hover:bg-cream rounded-e-xl disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={effectiveStock <= 0}
                onClick={handleAdd}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-terracotta text-white font-semibold text-sm hover:bg-terracotta-dark disabled:opacity-40 transition shadow-sm"
              >
                <ShoppingBag className="w-4 h-4" />
                {effectiveStock > 0 ? t('addToBag') : t('outOfStock')}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label={isWished(product.id) ? t('savedInWishlist') : t('saveToWishlist')}
                title={isWished(product.id) ? t('savedInWishlist') : t('saveToWishlist')}
                className={`p-3.5 rounded-xl border transition shrink-0 ${
                  isWished(product.id)
                    ? 'bg-terracotta/10 border-terracotta text-terracotta'
                    : 'bg-white border-sand text-espresso hover:border-terracotta hover:text-terracotta'
                }`}
              >
                <Heart className={`w-5 h-5 ${isWished(product.id) ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={effectiveStock <= 0}
              onClick={handleBuyNow}
              className="w-full py-3.5 px-6 rounded-xl bg-espresso text-cream font-semibold text-sm hover:bg-cocoa disabled:opacity-40 transition"
            >
              {t('orderNowCod')}
            </button>

            {effectiveStock <= 0 && (
              <form
                onSubmit={handleNotifySubmit}
                className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-espresso">
                  <Bell className="w-4 h-4 text-terracotta shrink-0" />
                  <span>{t('notifyMeTitle')}</span>
                </div>
                <p className="text-[11px] text-cocoa leading-relaxed">{t('notifyMeDesc')}</p>
                {notifySuccess ? (
                  <div className="p-2.5 rounded-xl bg-sage/15 text-sage text-xs font-semibold">
                    {notifySuccess}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={notifyName}
                      onChange={(e) => setNotifyName(e.target.value)}
                      placeholder={t('notifyNamePh')}
                      className="sm:col-span-4 rounded-xl border border-sand bg-white px-3 py-2 text-xs text-espresso"
                    />
                    <input
                      type="text"
                      required
                      value={notifyContact}
                      onChange={(e) => setNotifyContact(e.target.value)}
                      placeholder={t('notifyContactPh')}
                      className="sm:col-span-5 rounded-xl border border-sand bg-white px-3 py-2 text-xs text-espresso"
                    />
                    <button
                      type="submit"
                      disabled={notifySaving}
                      className="sm:col-span-3 rounded-xl bg-terracotta text-white text-xs font-semibold py-2 px-3 hover:bg-terracotta-dark disabled:opacity-50"
                    >
                      {notifySaving ? '...' : t('notifyMeBtn')}
                    </button>
                  </div>
                )}
                {notifyError && <p className="text-[11px] text-red-600">{notifyError}</p>}
              </form>
            )}
          </div>

          {/* Delivery Perks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-white border border-sand text-xs text-cocoa">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-terracotta shrink-0" />
              <span>{t('deliveryPerk1')}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-terracotta shrink-0" />
              <span>{t('deliveryPerk2')}</span>
            </div>
          </div>

          {/* Collapsible Accordions */}
          <div className="divide-y divide-sand border-y border-sand">
            {[
              {
                key: 'description',
                title: t('accDescription'),
                body: productDescription,
              },
              {
                key: 'fabric',
                title: t('accFabric'),
                body: productFabricCare || t('accFabricDefault'),
              },
              {
                key: 'shipping',
                title: t('accShipping'),
                body: t('accShippingBody'),
              },
            ].map((section) => {
              const isOpen = openAccordion === section.key;
              return (
                <div key={section.key} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(isOpen ? '' : section.key)}
                    className="w-full flex items-center justify-between text-start font-semibold text-sm text-espresso"
                  >
                    <span>{section.title}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-cocoa transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm text-cocoa leading-relaxed">{section.body}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section id="reviews" className="scroll-mt-20 mt-16 pt-12 border-t border-sand">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            {reviewSummary.total > 0 && (
              <div className="bg-white rounded-3xl border border-sand p-6 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-terracotta">
                  {t('custReviewsEyebrow')}
                </p>
                <div className="flex items-end gap-4">
                  <div className="font-serif text-4xl font-bold text-espresso">
                    {Number(reviewSummary.average).toFixed(1)}
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= Math.round(reviewSummary.average)
                              ? 'fill-current'
                              : 'text-sand'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-cocoa mt-1">
                      {t('basedOnReviews', { count: reviewSummary.total })}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = Number(reviewSummary.breakdown?.[String(star)] || 0);
                    const pct = Math.round((count / reviewSummary.total) * 100);
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs text-cocoa">
                        <span className="w-6 font-semibold">{star}★</span>
                        <div className="flex-1 h-2 rounded-full bg-cream overflow-hidden border border-sand/60">
                          <div
                            className="h-full bg-amber-400 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-7 text-end">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Write a Review Form */}
            <form
              onSubmit={handleReviewSubmit}
              className="bg-white rounded-3xl border border-sand p-6 space-y-4"
            >
              <h3 className="font-serif text-xl font-bold text-espresso">{t('writeReviewTitle')}</h3>

              {reviewError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {reviewError}
                </div>
              )}
              {reviewSuccess && (
                <div className="p-3 rounded-xl bg-sage/10 border border-sage/30 text-xs text-sage font-semibold">
                  {reviewSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
                  {t('yourRating')}
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                      aria-label={`Rate ${star} stars`}
                      className="p-1"
                    >
                      <Star
                        className={`w-6 h-6 transition ${
                          star <= reviewForm.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-sand hover:text-amber-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                    {t('yourName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={reviewForm.author_name}
                    onChange={(e) => setReviewForm({ ...reviewForm, author_name: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2 text-sm text-espresso"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                    {t('cityLbl')}
                  </label>
                  <input
                    type="text"
                    value={reviewForm.author_city}
                    onChange={(e) => setReviewForm({ ...reviewForm, author_city: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2 text-sm text-espresso"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                  {t('reviewTitleLbl')}
                </label>
                <input
                  type="text"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                  placeholder={t('reviewTitlePh')}
                  className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2 text-sm text-espresso"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                  {t('yourReviewLbl')}
                </label>
                <textarea
                  required
                  rows={3}
                  minLength={5}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder={t('yourReviewPh')}
                  className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2 text-sm text-espresso"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-3 rounded-xl bg-espresso text-cream text-sm font-semibold hover:bg-terracotta disabled:opacity-50 transition"
              >
                {submittingReview ? t('submitting') : t('submitReview')}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="bg-white rounded-3xl border border-sand p-10 text-center">
                <p className="font-serif text-lg font-bold text-espresso">{t('noReviewsYet')}</p>
                <p className="text-sm text-cocoa mt-1">{t('beFirstReview')}</p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="bg-white rounded-2xl border border-sand p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${s <= rev.rating ? 'fill-current' : 'text-sand'}`}
                          />
                        ))}
                      </div>
                      {rev.is_verified_purchase && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sage bg-sage/10 px-2.5 py-0.5 rounded-full">
                          <Check className="w-3 h-3" />
                          {t('verifiedPurchase')}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-cocoa/70">
                      {rev.created_at ? new Date(rev.created_at).toLocaleDateString() : ''}
                    </span>
                  </div>

                  {rev.title && (
                    <h4 className="font-semibold text-sm text-espresso">{rev.title}</h4>
                  )}
                  <p className="text-sm text-cocoa leading-relaxed">{rev.comment}</p>
                  <div className="text-xs font-medium text-espresso pt-1">
                    {rev.author_name}
                    {rev.author_city && <span className="text-cocoa/75"> • {rev.author_city}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-espresso mb-6">
            {t('relatedTitle')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white/95 backdrop-blur-md border-t border-sand px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
        <div>
          <div className="text-[11px] text-cocoa truncate max-w-[140px]">{productName}</div>
          <div className="text-base font-bold text-espresso">{formatPrice(effectivePrice)}</div>
        </div>
        <button
          type="button"
          disabled={effectiveStock <= 0}
          onClick={handleAdd}
          className="flex-1 max-w-[200px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-terracotta text-white text-sm font-semibold disabled:opacity-40"
        >
          <ShoppingBag className="w-4 h-4" />
          {effectiveStock > 0 ? t('addToBag') : t('outOfStock')}
        </button>
      </div>
    </div>
  );
}
