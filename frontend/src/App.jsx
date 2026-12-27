import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ScrollManager from './components/ScrollManager';
import StorefrontLayout from './components/StorefrontLayout';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { CustomerAuthProvider } from './context/CustomerAuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { StoreProvider } from './context/StoreContext';
import { WishlistProvider } from './context/WishlistContext';
import HomePage from './pages/HomePage';
import ProductDetailPage from './pages/ProductDetailPage';
import ShopPage from './pages/ShopPage';
import { adminChunkLoaders } from './lib/adminRoutes';

// Admin panel and less-visited pages load on demand so the storefront opens faster on mobile.
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const CustomerAuthPage = lazy(() => import('./pages/CustomerAuthPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const InfoPage = lazy(() => import('./pages/InfoPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const TrackOrderPage = lazy(() => import('./pages/TrackOrderPage'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const AdminCategoriesPage = lazy(adminChunkLoaders['/admin/categories']);
const AdminCouponsPage = lazy(adminChunkLoaders['/admin/coupons']);
const AdminDashboardPage = lazy(adminChunkLoaders['/admin']);
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminOrdersPage = lazy(adminChunkLoaders['/admin/orders']);
const AdminProductsPage = lazy(adminChunkLoaders['/admin/products']);
const AdminReviewsPage = lazy(adminChunkLoaders['/admin/reviews']);
const AdminSettingsPage = lazy(adminChunkLoaders['/admin/settings']);
const AdminShippingPage = lazy(adminChunkLoaders['/admin/shipping']);

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center" role="status" aria-label="Loading">
      <div className="w-8 h-8 rounded-full border-2 border-sand border-t-terracotta animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <LanguageProvider>
        <AuthProvider>
          <CustomerAuthProvider>
            <StoreProvider>
              <WishlistProvider>
                <CartProvider>
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      {/* Public Storefront */}
                      <Route element={<StorefrontLayout />}>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/shop" element={<ShopPage />} />
                        <Route path="/category/:slug" element={<ShopPage />} />
                        <Route path="/product/:slug" element={<ProductDetailPage />} />
                        <Route path="/checkout" element={<CheckoutPage />} />
                        <Route path="/track-order" element={<TrackOrderPage />} />
                        <Route path="/wishlist" element={<WishlistPage />} />
                        <Route path="/login" element={<CustomerAuthPage initialMode="login" />} />
                        <Route path="/register" element={<CustomerAuthPage initialMode="register" />} />
                        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                        <Route path="/reset-password" element={<ResetPasswordPage />} />
                        <Route path="/account" element={<AccountPage />} />
                        <Route path="/shipping-returns" element={<InfoPage pageKey="shipping" />} />
                        <Route path="/privacy-policy" element={<InfoPage pageKey="privacy" />} />
                        <Route path="/terms" element={<InfoPage pageKey="terms" />} />
                        <Route path="/faq" element={<InfoPage pageKey="faq" />} />
                      </Route>

                      {/* Admin Panel */}
                      <Route path="/admin/login" element={<AdminLoginPage />} />
                      <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminDashboardPage />} />
                        <Route path="orders" element={<AdminOrdersPage />} />
                        <Route path="products" element={<AdminProductsPage />} />
                        <Route path="categories" element={<AdminCategoriesPage />} />
                        <Route path="coupons" element={<AdminCouponsPage />} />
                        <Route path="reviews" element={<AdminReviewsPage />} />
                        <Route path="shipping" element={<AdminShippingPage />} />
                        <Route path="settings" element={<AdminSettingsPage />} />
                      </Route>

                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </CartProvider>
              </WishlistProvider>
            </StoreProvider>
          </CustomerAuthProvider>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
