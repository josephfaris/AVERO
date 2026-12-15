import { cachedApiRequest, getAdminToken, peekApiCache } from './api';

export const adminChunkLoaders = {
  '/admin': () => import('../pages/admin/AdminDashboardPage'),
  '/admin/orders': () => import('../pages/admin/AdminOrdersPage'),
  '/admin/products': () => import('../pages/admin/AdminProductsPage'),
  '/admin/categories': () => import('../pages/admin/AdminCategoriesPage'),
  '/admin/coupons': () => import('../pages/admin/AdminCouponsPage'),
  '/admin/reviews': () => import('../pages/admin/AdminReviewsPage'),
  '/admin/shipping': () => import('../pages/admin/AdminShippingPage'),
  '/admin/settings': () => import('../pages/admin/AdminSettingsPage'),
};

export const adminEndpoints = {
  '/admin': ['/api/admin/dashboard'],
  '/admin/orders': ['/api/admin/orders'],
  '/admin/products': ['/api/admin/products', '/api/admin/categories'],
  '/admin/categories': ['/api/admin/categories'],
  '/admin/coupons': ['/api/admin/coupons'],
  '/admin/reviews': ['/api/admin/reviews'],
  '/admin/shipping': ['/api/admin/shipping-zones'],
  '/admin/settings': ['/api/admin/settings'],
};

/**
 * Preload a route's JS chunk and warm its primary GET endpoint(s).
 */
export function prefetchAdminRoute(routePath) {
  const loader = adminChunkLoaders[routePath];
  if (loader) {
    void loader().catch(() => {});
  }

  if (!getAdminToken()) return;

  const endpoints = adminEndpoints[routePath] || [];
  for (const url of endpoints) {
    void cachedApiRequest(url, { ttlMs: 45000 }).catch(() => {});
  }
}

const CORE_WARM_ROUTES = ['/admin/orders', '/admin/products', '/admin/categories', '/admin'];

/**
 * Sequentially warm core admin tabs so single-threaded dev servers aren't congested.
 */
export async function warmCoreAdminRoutes(currentPath) {
  if (!getAdminToken()) return;

  for (const routePath of CORE_WARM_ROUTES) {
    if (routePath === currentPath) continue;

    const loader = adminChunkLoaders[routePath];
    if (loader) {
      void loader().catch(() => {});
    }

    const endpoints = adminEndpoints[routePath] || [];
    for (const url of endpoints) {
      if (peekApiCache(url)) continue;
      try {
        await cachedApiRequest(url, { ttlMs: 45000 });
      } catch {
        // ignore background warm errors
      }
    }
  }
}
