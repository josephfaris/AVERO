<?php

use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\AdminCategoryController;
use App\Http\Controllers\Api\AdminCouponController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminOrderController;
use App\Http\Controllers\Api\AdminProductController;
use App\Http\Controllers\Api\AdminReviewController;
use App\Http\Controllers\Api\AdminSettingController;
use App\Http\Controllers\Api\AdminShippingZoneController;
use App\Http\Controllers\Api\AdminWhatsAppController;
use App\Http\Controllers\Api\CouponController;
use App\Http\Controllers\Api\CustomerAuthController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\RestockAlertController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\StorefrontController;
use App\Http\Controllers\Api\WishlistController;
use App\Http\Middleware\EnsureIsAdmin;
use Illuminate\Support\Facades\Route;

// Public Storefront Endpoints
Route::get('/home', [StorefrontController::class, 'home']);
Route::get('/store/config', [StorefrontController::class, 'config']);
Route::get('/shipping-zones', [StorefrontController::class, 'shippingZones']);
Route::get('/categories', [StorefrontController::class, 'categories']);
Route::get('/products', [StorefrontController::class, 'products']);
Route::get('/products/{slug}', [StorefrontController::class, 'productBySlug']);
Route::get('/products/{slug}/reviews', [ReviewController::class, 'index']);
Route::post('/products/{slug}/reviews', [ReviewController::class, 'store'])->middleware('throttle:10,1');
Route::post('/products/{slug}/notify', [RestockAlertController::class, 'store'])->middleware('throttle:10,1');
Route::post('/coupons/validate', [CouponController::class, 'validateCode'])->middleware('throttle:30,1');
Route::post('/orders', [OrderController::class, 'store'])->middleware('throttle:20,1');
Route::get('/orders/track', [OrderController::class, 'track'])->middleware('throttle:10,1');

// Customer Auth & Account Endpoints
Route::post('/auth/register', [CustomerAuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/auth/login', [CustomerAuthController::class, 'login'])->middleware('throttle:15,1');
Route::post('/auth/google', [CustomerAuthController::class, 'googleAuth'])->middleware('throttle:20,1');
Route::post('/auth/forgot-password', [CustomerAuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
Route::post('/auth/reset-password', [CustomerAuthController::class, 'resetPassword'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [CustomerAuthController::class, 'logout']);
    Route::get('/auth/me', [CustomerAuthController::class, 'me']);
    Route::put('/auth/profile', [CustomerAuthController::class, 'updateProfile']);

    Route::get('/customer/orders', [CustomerAuthController::class, 'orders']);
    Route::get('/customer/addresses', [CustomerAuthController::class, 'addresses']);
    Route::post('/customer/addresses', [CustomerAuthController::class, 'storeAddress']);
    Route::put('/customer/addresses/{id}', [CustomerAuthController::class, 'updateAddress']);
    Route::delete('/customer/addresses/{id}', [CustomerAuthController::class, 'destroyAddress']);

    Route::get('/customer/wishlist', [WishlistController::class, 'index']);
    Route::post('/customer/wishlist/toggle', [WishlistController::class, 'toggle']);
    Route::post('/customer/wishlist/sync', [WishlistController::class, 'sync']);
    Route::delete('/customer/wishlist/{productId}', [WishlistController::class, 'destroy']);
});

// Admin Auth
Route::post('/admin/login', [AdminAuthController::class, 'login'])->middleware('throttle:15,1');

// Protected Admin Endpoints
Route::prefix('admin')
    ->middleware(['auth:sanctum', EnsureIsAdmin::class])
    ->group(function () {
        Route::post('/logout', [AdminAuthController::class, 'logout']);
        Route::get('/me', [AdminAuthController::class, 'me']);

        Route::get('/dashboard', [AdminDashboardController::class, 'index']);

        Route::get('/orders', [AdminOrderController::class, 'index']);
        Route::get('/orders/{id}', [AdminOrderController::class, 'show']);
        Route::patch('/orders/{id}/status', [AdminOrderController::class, 'updateStatus']);
        Route::post('/orders/{id}/whatsapp', [AdminOrderController::class, 'sendWhatsApp']);
        Route::delete('/orders/{id}', [AdminOrderController::class, 'destroy']);

        Route::get('/products', [AdminProductController::class, 'index']);
        Route::post('/products', [AdminProductController::class, 'store']);
        Route::patch('/products/bulk-stock', [AdminProductController::class, 'bulkStock']);
        Route::post('/products/{id}', [AdminProductController::class, 'update']);
        Route::put('/products/{id}', [AdminProductController::class, 'update']);
        Route::delete('/products/{id}', [AdminProductController::class, 'destroy']);

        Route::get('/restock-alerts', [RestockAlertController::class, 'adminIndex']);
        Route::delete('/restock-alerts/{id}', [RestockAlertController::class, 'destroy']);

        Route::get('/categories', [AdminCategoryController::class, 'index']);
        Route::post('/categories', [AdminCategoryController::class, 'store']);
        Route::put('/categories/{id}', [AdminCategoryController::class, 'update']);
        Route::delete('/categories/{id}', [AdminCategoryController::class, 'destroy']);

        Route::get('/coupons', [AdminCouponController::class, 'index']);
        Route::post('/coupons', [AdminCouponController::class, 'store']);
        Route::put('/coupons/{id}', [AdminCouponController::class, 'update']);
        Route::delete('/coupons/{id}', [AdminCouponController::class, 'destroy']);

        Route::get('/reviews', [AdminReviewController::class, 'index']);
        Route::patch('/reviews/{id}', [AdminReviewController::class, 'update']);
        Route::delete('/reviews/{id}', [AdminReviewController::class, 'destroy']);

        Route::get('/settings', [AdminSettingController::class, 'index']);
        Route::put('/settings', [AdminSettingController::class, 'update']);

        Route::get('/whatsapp/status', [AdminWhatsAppController::class, 'status']);
        Route::post('/whatsapp/connect', [AdminWhatsAppController::class, 'connect']);
        Route::post('/whatsapp/logout', [AdminWhatsAppController::class, 'logout']);
        Route::post('/whatsapp/test', [AdminWhatsAppController::class, 'sendTest']);

        Route::get('/shipping-zones', [AdminShippingZoneController::class, 'index']);
        Route::post('/shipping-zones', [AdminShippingZoneController::class, 'store']);
        Route::put('/shipping-zones/bulk', [AdminShippingZoneController::class, 'bulkUpdate']);
        Route::put('/shipping-zones/{id}', [AdminShippingZoneController::class, 'update']);
        Route::delete('/shipping-zones/{id}', [AdminShippingZoneController::class, 'destroy']);
    });
