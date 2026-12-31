import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'avero_cart_v2';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY) || localStorage.getItem('avero_cart_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addToCart = (
    product,
    { color = null, size = null, quantity = 1, variant = null, openDrawer = true } = {}
  ) => {
    let resolvedVariant = variant;
    if (!resolvedVariant && Array.isArray(product?.variants) && product.variants.length > 0) {
      if (color || size) {
        resolvedVariant =
          product.variants.find(
            (v) =>
              (!color || v.color === color) &&
              (!size || v.size === size) &&
              v.is_active !== false
          ) || null;
      }
      if (!resolvedVariant) {
        resolvedVariant =
          product.variants.find((v) => v.is_active !== false && v.stock > 0) ||
          product.variants[0];
      }
    }

    const resolvedColor =
      resolvedVariant?.color || color || product?.colors?.[0]?.name || 'Default';
    const resolvedSize =
      resolvedVariant?.size || size || product?.sizes?.[0] || 'One Size';
    const availableStock = resolvedVariant
      ? Number(resolvedVariant.stock ?? 0)
      : Number(product?.stock ?? 0);

    if (availableStock <= 0) {
      return;
    }

    const unitPrice =
      resolvedVariant?.price_override != null
        ? Number(resolvedVariant.price_override)
        : Number(product.price);
    const image = resolvedVariant?.image_url || product?.images?.[0] || '/images/women-warmers.jpg';
    const key = resolvedVariant
      ? `${product.id}__v${resolvedVariant.id}`
      : `${product.id}__${resolvedColor}__${resolvedSize}`;

    setItems((prev) => {
      const existing = prev.find((entry) => entry.key === key);
      if (existing) {
        return prev.map((entry) =>
          entry.key === key
            ? {
                ...entry,
                stock: availableStock,
                price: unitPrice,
                quantity: Math.min(entry.quantity + quantity, availableStock),
              }
            : entry
        );
      }
      return [
        ...prev,
        {
          key,
          product_id: product.id,
          variant_id: resolvedVariant?.id || null,
          sku: resolvedVariant?.sku || null,
          slug: product.slug,
          name: product.name,
          price: unitPrice,
          image,
          color: resolvedColor,
          size: resolvedSize,
          quantity: Math.min(quantity, availableStock),
          stock: availableStock,
        },
      ];
    });
    if (openDrawer) setIsCartOpen(true);
  };

  const updateQuantity = (key, quantity) => {
    if (quantity <= 0) {
      removeItem(key);
      return;
    }
    setItems((prev) =>
      prev.map((entry) =>
        entry.key === key
          ? { ...entry, quantity: Math.min(quantity, Math.max(1, entry.stock || 20)) }
          : entry
      )
    );
  };

  const removeItem = (key) => {
    setItems((prev) => prev.filter((entry) => entry.key !== key));
  };

  const clearCart = () => {
    setItems([]);
  };

  const value = useMemo(() => {
    const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return {
      items,
      cartCount,
      subtotal,
      isCartOpen,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [items, isCartOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
