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
        $ordersByStatus = Order::query()
            ->select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status');

        $totalOrders = (int) $ordersByStatus->sum();
        $pendingOrders = (int) ($ordersByStatus['pending'] ?? 0);
        $totalRevenue = (float) Order::query()
            ->where('status', '!=', 'cancelled')
            ->sum('total');

        $productStats = Product::query()
            ->selectRaw('COUNT(*) as total, COALESCE(SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END), 0) as low_stock')
            ->first();
        $totalProducts = (int) ($productStats->total ?? 0);
        $lowStockCount = (int) ($productStats->low_stock ?? 0);

        $lowStockVariantsCount = ProductVariant::query()->where('is_active', true)->where('stock', '<=', 3)->count();
        $totalCustomers = User::query()->where('is_admin', false)->count();
        $activeCouponsCount = Coupon::query()->where('is_active', true)->count();

        $reviewStats = Review::query()
            ->selectRaw('COUNT(*) as total, COALESCE(SUM(CASE WHEN is_approved = 0 THEN 1 ELSE 0 END), 0) as hidden')
            ->first();
        $totalReviews = (int) ($reviewStats->total ?? 0);
        $hiddenReviews = (int) ($reviewStats->hidden ?? 0);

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
