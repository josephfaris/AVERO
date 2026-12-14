<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Review;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class AdminDashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $totalOrders = Order::query()->count();
        $pendingOrders = Order::query()->where('status', 'pending')->count();
        $totalRevenue = (float) Order::query()
            ->where('status', '!=', 'cancelled')
            ->sum('total');
        $totalProducts = Product::query()->count();
        $lowStockCount = Product::query()->where('stock', '<=', 5)->count();
        $lowStockVariantsCount = ProductVariant::query()->where('is_active', true)->where('stock', '<=', 3)->count();
        $totalCustomers = User::query()->where('is_admin', false)->count();
        $activeCouponsCount = Coupon::query()->where('is_active', true)->count();
        $totalReviews = Review::query()->count();
        $hiddenReviews = Review::query()->where('is_approved', false)->count();

        $ordersByStatus = Order::query()
            ->select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status');

        $recentOrders = Order::query()
            ->with('items')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(8)
            ->get();

        $lowStockProducts = Product::query()
            ->with('category:id,name')
            ->where('stock', '<=', 5)
            ->orderBy('stock')
            ->limit(8)
            ->get();

        $lowStockVariants = ProductVariant::query()
            ->with('product:id,name,slug')
            ->where('is_active', true)
            ->where('stock', '<=', 3)
            ->orderBy('stock')
            ->limit(8)
            ->get();

        return response()->json([
            'kpis' => [
                'total_orders' => $totalOrders,
                'pending_orders' => $pendingOrders,
                'total_revenue' => round($totalRevenue, 2),
                'total_products' => $totalProducts,
                'low_stock_count' => $lowStockCount,
                'low_stock_variants_count' => $lowStockVariantsCount,
                'total_customers' => $totalCustomers,
                'active_coupons_count' => $activeCouponsCount,
                'total_reviews' => $totalReviews,
                'hidden_reviews' => $hiddenReviews,
            ],
            'orders_by_status' => $ordersByStatus,
            'recent_orders' => $recentOrders,
            'low_stock_products' => $lowStockProducts,
            'low_stock_variants' => $lowStockVariants,
        ]);
    }
}
