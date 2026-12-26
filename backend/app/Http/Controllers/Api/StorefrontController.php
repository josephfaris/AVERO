<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\Review;
use App\Models\Setting;
use App\Models\ShippingZone;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class StorefrontController extends Controller
{
    public function home(): JsonResponse
    {
        $payload = Cache::remember(StorefrontCache::HOME_KEY, 60, function () {
            $withRelations = [
                'category:id,name,name_ar,slug',
                'variants' => fn ($q) => $q->where('is_active', true)->orderBy('id'),
            ];

            return [
                'config' => $this->buildConfigPayload(),
                'categories' => $this->queryCategories(),
                'bestsellers' => Product::query()
                    ->with($withRelations)
                    ->where('is_active', true)
                    ->where('is_bestseller', true)
                    ->orderByDesc('reviews_count')
                    ->orderByDesc('id')
                    ->limit(4)
                    ->get(),
                'featured' => Product::query()
                    ->with($withRelations)
                    ->where('is_active', true)
                    ->where('is_featured', true)
                    ->orderByDesc('created_at')
                    ->orderByDesc('id')
                    ->limit(8)
                    ->get(),
                'reviews' => Review::query()
                    ->with('product:id,name,name_ar,slug')
                    ->where('is_approved', true)
                    ->where('rating', '>=', 4)
                    ->orderByDesc('is_verified_purchase')
                    ->orderByDesc('created_at')
                    ->orderByDesc('id')
                    ->limit(4)
                    ->get(),
                'shipping_zones' => ShippingZone::getAllCached()
                    ->where('is_active', true)
                    ->values(),
            ];
        });

        return response()->json($payload);
    }

    public function shippingZones(): JsonResponse
    {
        $zones = ShippingZone::getAllCached()
            ->where('is_active', true)
            ->values();

        return response()->json($zones);
    }

    public function config(): JsonResponse
    {
        return response()->json($this->buildConfigPayload());
    }

    public function categories(): JsonResponse
    {
        $categories = Cache::remember(StorefrontCache::CATEGORIES_KEY, 120, function () {
            return $this->queryCategories();
        });

        return response()->json($categories);
    }

    public function products(Request $request): JsonResponse
    {
        $query = Product::query()
            ->with([
                'category:id,name,name_ar,slug',
                'variants' => fn ($q) => $q->where('is_active', true)->orderBy('id'),
            ])
            ->where('is_active', true);

        if ($request->filled('category')) {
            $categorySlug = $request->string('category')->toString();
            $matched = Category::query()
                ->with('children:id,parent_id')
                ->where('slug', $categorySlug)
                ->first();

            if ($matched) {
                $ids = collect([$matched->id])
                    ->merge($matched->children->pluck('id'))
                    ->unique()
                    ->values()
                    ->all();
                $query->whereIn('category_id', $ids);
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        if ($request->filled('search')) {
            $search = trim($request->string('search')->toString());
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('name_ar', 'like', "%{$search}%")
                    ->orWhere('subtitle', 'like', "%{$search}%")
                    ->orWhere('subtitle_ar', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('description_ar', 'like', "%{$search}%");
            });
        }

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        if ($request->boolean('bestseller')) {
            $query->where('is_bestseller', true);
        }

        match ($request->string('sort')->toString()) {
            'price_asc' => $query->orderBy('price', 'asc'),
            'price_desc' => $query->orderBy('price', 'desc'),
            'bestselling' => $query->orderByDesc('is_bestseller')->orderByDesc('reviews_count'),
            default => $query->orderByDesc('created_at')->orderByDesc('id'),
        };

        $perPage = min(max((int) $request->integer('per_page', 24), 1), 60);

        return response()->json($query->paginate($perPage));
    }

    public function productBySlug(string $slug): JsonResponse
    {
        $product = Product::query()
            ->with([
                'category:id,parent_id,name,name_ar,slug',
                'category.parent:id,name,name_ar,slug',
                'variants' => fn ($q) => $q->where('is_active', true)->orderBy('id'),
            ])
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        $related = Product::query()
            ->with([
                'category:id,name,name_ar,slug',
                'variants' => fn ($q) => $q->where('is_active', true)->orderBy('id'),
            ])
            ->where('category_id', $product->category_id)
            ->where('id', '!=', $product->id)
            ->where('is_active', true)
            ->orderByDesc('is_bestseller')
            ->limit(4)
            ->get();

        $reviews = $product->reviews()
            ->where('is_approved', true)
            ->orderByDesc('is_verified_purchase')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(10)
            ->get();

        return response()->json([
            'product' => $product,
            'related' => $related,
            'reviews' => $reviews,
            'review_summary' => ReviewController::buildSummary($product),
        ]);
    }

    private function buildConfigPayload(): array
    {
        $settings = Setting::getAllCached();

        return [
            'store_name' => $settings['store_name'] ?? 'Avero',
            'announcement_text' => $settings['announcement_text'] ?? 'Free Shipping across Egypt on orders over 2,000 EGP • Cash on Delivery Available',
            'announcement_text_ar' => $settings['announcement_text_ar'] ?? 'شحن مجاني لجميع محافظات مصر للطلبات فوق 2,000 ج.م • متاح الدفع عند الاستلام',
            'free_shipping_threshold' => (float) ($settings['free_shipping_threshold'] ?? 2000),
            'shipping_fee' => (float) ($settings['shipping_fee'] ?? 85),
            'whatsapp_number' => $settings['whatsapp_number'] ?? '',
            'currency' => $settings['currency'] ?? 'EGP',
            'promo_coupons' => Coupon::query()
                ->usable()
                ->orderByDesc('id')
                ->limit(3)
                ->get(['code', 'type', 'value', 'min_order_amount']),
            'google_client_id' => config('services.google.client_id') ?: null,
        ];
    }

    private function queryCategories()
    {
        $categories = Category::query()
            ->whereNull('parent_id')
            ->withCount(['products' => fn ($query) => $query->where('is_active', true)])
            ->with([
                'children' => fn ($query) => $query
                    ->withCount(['products' => fn ($pq) => $pq->where('is_active', true)])
                    ->orderBy('sort_order')
                    ->orderBy('name'),
            ])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return $categories->map(function (Category $cat) {
            $directCount = (int) ($cat->products_count ?? 0);
            $childrenCount = (int) $cat->children->sum('products_count');
            $cat->setAttribute('direct_products_count', $directCount);
            $cat->setAttribute('products_count', $directCount + $childrenCount);

            return $cat;
        })->values();
    }
}
