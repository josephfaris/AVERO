import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useWishlist } from '../context/WishlistContext';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isWished, toggleWishlist } = useWishlist();
  const { t, loc, formatPrice, translateColor } = useLanguage();
  const wished = isWished(product.id);
  const [activeColorImg, setActiveColorImg] = useState(null);
  const [activeColorName, setActiveColorName] = useState(null);

  const productName = loc(product, 'name');
  const categoryName = product.category ? loc(product.category, 'name') : t('warmersFallback');
  const baseImage = product.images?.[0] || '/images/women-warmers.jpg';
  const image = activeColorImg || baseImage;

  const resolveColorImage = (colorObj, idx) => {
    if (colorObj?.image_url) return colorObj.image_url;
    const match = Array.isArray(product.variants)
      ? product.variants.find((v) => v.color === colorObj?.name && v.image_url)
      : null;
    if (match?.image_url) return match.image_url;
    return idx === 0 ? baseImage : null;
  };
  const hasDiscount =
    product.compare_at_price && Number(product.compare_at_price) > Number(product.price);
  const discountPercent = hasDiscount
    ? Math.round(
        ((Number(product.compare_at_price) - Number(product.price)) /
          Number(product.compare_at_price)) *
          100
      )
    : 0;

  return (
    <div className="group bg-white rounded-2xl border border-sand/80 overflow-hidden flex flex-col transition duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <Link to={`/product/${product.slug}`} className="relative aspect-[4/5] bg-cream overflow-hidden">
        <img
          src={image}
          alt={productName}
          loading="lazy"
          className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
        />

        {/* Badges */}
        <div className="absolute top-2.5 start-2.5 flex flex-col gap-1.5">
          {hasDiscount && (
            <span className="px-2.5 py-1 rounded-full bg-terracotta text-white text-[11px] font-bold shadow-xs">
              -{discountPercent}%
            </span>
          )}
          {product.is_bestseller && (
            <span className="px-2.5 py-1 rounded-full bg-espresso/90 text-cream text-[10px] font-semibold tracking-wide uppercase">
              {t('bestseller')}
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
          aria-label={wished ? t('removeFromWishlist') : t('saveToWishlist')}
          className={`absolute top-2.5 end-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm border transition shadow-xs ${
            wished
              ? 'bg-terracotta text-white border-terracotta'
              : 'bg-white/90 text-espresso border-sand hover:text-terracotta'
          }`}
        >
          <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
        </button>

        {/* Out of stock badge */}
        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-cream/65 backdrop-blur-[1px] flex items-center justify-center">
            <span className="px-3.5 py-1.5 rounded-full bg-espresso text-cream text-xs font-bold shadow-sm">
              {t('soldOut')}
            </span>
          </div>
        )}
      </Link>

      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-cocoa/80 mb-1">
            <span className="truncate">{categoryName}</span>
            {product.reviews_count > 0 && (
              <span className="inline-flex items-center gap-0.5 shrink-0 font-medium text-espresso">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {Number(product.rating).toFixed(1)}
              </span>
            )}
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="block font-semibold text-sm sm:text-base text-espresso hover:text-terracotta transition line-clamp-2 leading-snug"
          >
            {productName}
          </Link>

          {/* Color Swatches */}
          {Array.isArray(product.colors) && product.colors.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2">
              {product.colors.slice(0, 4).map((c, idx) => {
                const swatchImg = resolveColorImage(c, idx);
                const isActive = activeColorName === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    title={translateColor(c.name)}
                    aria-label={translateColor(c.name)}
                    onMouseEnter={() => {
                      if (swatchImg) {
                        setActiveColorImg(swatchImg);
                        setActiveColorName(c.name);
                      }
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (swatchImg) {
                        setActiveColorImg(swatchImg);
                        setActiveColorName(c.name);
                      }
                    }}
                    className={`w-3.5 h-3.5 rounded-full border transition ${
                      isActive
                        ? 'border-terracotta ring-2 ring-terracotta/30 scale-110'
                        : 'border-espresso/20 hover:scale-110'
                    }`}
                    style={{ backgroundColor: c.hex || '#C45D3E' }}
                  />
                );
              })}
              {product.colors.length > 4 && (
                <span className="text-[11px] text-cocoa">+{product.colors.length - 4}</span>
              )}
            </div>
          )}
        </div>

        <div className="pt-1 flex items-center justify-between gap-2">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
            <span className="text-sm sm:text-base font-bold text-espresso">
              {formatPrice(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-cocoa/60 line-through">
                {formatPrice(product.compare_at_price)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart({ ...product, name: productName })}
            aria-label={product.stock <= 0 ? t('outOfStock') : `Add ${productName} to bag`}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-cream border border-sand text-espresso text-xs font-semibold hover:bg-terracotta hover:text-white hover:border-terracotta disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-cream disabled:hover:text-espresso disabled:hover:border-sand transition shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {product.stock <= 0 ? t('outOfStock') : t('addToCartShort')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
