import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../lib/api';
import { useCustomerAuth } from './CustomerAuthContext';

const WishlistContext = createContext(null);
const GUEST_WISHLIST_KEY = 'avero_wishlist_v1';

function readGuestWishlist() {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestWishlist(products) {
  try {
    if (!products || products.length === 0) {
      localStorage.removeItem(GUEST_WISHLIST_KEY);
    } else {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(products));
    }
  } catch {
    // ignore
  }
}

export function WishlistProvider({ children }) {
  const { customer } = useCustomerAuth();
  const [wishlistProducts, setWishlistProducts] = useState(() => readGuestWishlist());
  const [wishedIds, setWishedIds] = useState(() =>
    readGuestWishlist().map((p) => Number(p.id))
  );
  const [loading, setLoading] = useState(false);
  const prevCustomerIdRef = useRef(null);

  const refreshWishlist = useCallback(async () => {
    if (!customer) {
      const guest = readGuestWishlist();
      setWishlistProducts(guest);
      setWishedIds(guest.map((p) => Number(p.id)));
      return;
    }

    setLoading(true);
    try {
      const guestProducts = readGuestWishlist();
      let data;
      if (guestProducts.length > 0) {
        data = await apiRequest('/api/customer/wishlist/sync', {
          method: 'POST',
          body: { product_ids: guestProducts.map((p) => Number(p.id)) },
        });
        writeGuestWishlist([]);
      } else {
        data = await apiRequest('/api/customer/wishlist');
      }
      setWishlistProducts(Array.isArray(data.products) ? data.products : []);
      setWishedIds(Array.isArray(data.product_ids) ? data.product_ids.map(Number) : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [customer]);

  useEffect(() => {
    const currentId = customer?.id || null;
    if (prevCustomerIdRef.current !== null && currentId === null) {
      // Customer logged out -> clean server wishlist state and load guest list
      const guest = readGuestWishlist();
      setWishlistProducts(guest);
      setWishedIds(guest.map((p) => Number(p.id)));
    } else {
      refreshWishlist();
    }
    prevCustomerIdRef.current = currentId;
  }, [customer, refreshWishlist]);

  const isWished = useCallback(
    (productId) => wishedIds.includes(Number(productId)),
    [wishedIds]
  );

  const toggleWishlist = useCallback(
    async (product) => {
      if (!product?.id) return false;
      const pid = Number(product.id);
      const currentlyWished = wishedIds.includes(pid);

      // Optimistic update
      const nextIds = currentlyWished
        ? wishedIds.filter((id) => id !== pid)
        : [pid, ...wishedIds];
      const nextProducts = currentlyWished
        ? wishlistProducts.filter((p) => Number(p.id) !== pid)
        : [product, ...wishlistProducts.filter((p) => Number(p.id) !== pid)];

      setWishedIds(nextIds);
      setWishlistProducts(nextProducts);

      if (!customer) {
        writeGuestWishlist(nextProducts);
        return !currentlyWished;
      }

      try {
        const res = await apiRequest('/api/customer/wishlist/toggle', {
          method: 'POST',
          body: { product_id: pid },
        });
        setWishedIds(Array.isArray(res.product_ids) ? res.product_ids.map(Number) : nextIds);
        return Boolean(res.wished);
      } catch {
        // Revert on error
        setWishedIds(wishedIds);
        setWishlistProducts(wishlistProducts);
        return currentlyWished;
      }
    },
    [customer, wishedIds, wishlistProducts]
  );

  const removeFromWishlist = useCallback(
    async (productId) => {
      const pid = Number(productId);
      const prevIds = wishedIds;
      const prevProducts = wishlistProducts;

      const nextIds = prevIds.filter((id) => id !== pid);
      const nextProducts = prevProducts.filter((p) => Number(p.id) !== pid);
      setWishedIds(nextIds);
      setWishlistProducts(nextProducts);

      if (!customer) {
        writeGuestWishlist(nextProducts);
        return;
      }

      try {
        await apiRequest(`/api/customer/wishlist/${pid}`, { method: 'DELETE' });
      } catch {
        setWishedIds(prevIds);
        setWishlistProducts(prevProducts);
      }
    },
    [customer, wishedIds, wishlistProducts]
  );

  const value = useMemo(
    () => ({
      wishedIds,
      wishlistProducts,
      wishlistCount: wishedIds.length,
      loading,
      isWished,
      toggleWishlist,
      removeFromWishlist,
      refreshWishlist,
    }),
    [
      wishedIds,
      wishlistProducts,
      loading,
      isWished,
      toggleWishlist,
      removeFromWishlist,
      refreshWishlist,
    ]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
