import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { cachedApiRequest, invalidateApiCache } from '../lib/api';

const StoreContext = createContext(null);
const STORE_CACHE_KEY = 'avero_store_bootstrap_v2';

const DEFAULT_CONFIG = {
  store_name: 'Avero',
  announcement_text: 'Free Shipping across Egypt on orders over 2,000 EGP • Cash on Delivery Available',
  announcement_text_ar: 'شحن مجاني لجميع محافظات مصر للطلبات فوق 2,000 ج.م • متاح الدفع عند الاستلام',
  free_shipping_threshold: 2000,
  shipping_fee: 85,
  whatsapp_number: '+201000000000',
  currency: 'EGP',
};

const EMPTY_HOME = {
  bestsellers: [],
  featured: [],
  reviews: [],
};

function readBootstrapCache() {
  try {
    const raw = localStorage.getItem(STORE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeBootstrapCache(payload) {
  try {
    localStorage.setItem(STORE_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export function StoreProvider({ children }) {
  const [initialCache] = useState(() => readBootstrapCache());
  const [config, setConfig] = useState(() => ({
    ...DEFAULT_CONFIG,
    ...(initialCache?.config || {}),
  }));
  const [categories, setCategories] = useState(() =>
    Array.isArray(initialCache?.categories) ? initialCache.categories : []
  );
  const [shippingZones, setShippingZones] = useState(() =>
    Array.isArray(initialCache?.shippingZones) ? initialCache.shippingZones : []
  );
  const [homeData, setHomeData] = useState(() => ({
    ...EMPTY_HOME,
    ...(initialCache?.homeData || {}),
  }));
  const [loading, setLoading] = useState(() => !initialCache);

  const refreshStore = useCallback(async (force = false) => {
    if (force) {
      invalidateApiCache('/api/home');
    }
    try {
      const data = await cachedApiRequest('/api/home', { ttlMs: 30000, force });
      const nextConfig = { ...DEFAULT_CONFIG, ...(data.config || {}) };
      const nextCategories = Array.isArray(data.categories) ? data.categories : [];
      const nextZones = Array.isArray(data.shipping_zones) ? data.shipping_zones : [];
      const nextHomeData = {
        bestsellers: Array.isArray(data.bestsellers) ? data.bestsellers : [],
        featured: Array.isArray(data.featured) ? data.featured : [],
        reviews: Array.isArray(data.reviews) ? data.reviews : [],
      };
      setConfig(nextConfig);
      setCategories(nextCategories);
      setShippingZones(nextZones);
      setHomeData(nextHomeData);
      writeBootstrapCache({
        config: nextConfig,
        categories: nextCategories,
        shippingZones: nextZones,
        homeData: nextHomeData,
      });
    } catch {
      // keep cached/defaults if backend not yet reachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore(false);
  }, [refreshStore]);

  return (
    <StoreContext.Provider
      value={{ config, categories, shippingZones, homeData, loading, refreshStore }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
