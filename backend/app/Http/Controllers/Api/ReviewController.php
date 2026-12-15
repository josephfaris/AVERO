<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Review;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function index(string $slug, Request $request): JsonResponse
    {
        $product = Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        $perPage = min(max((int) $request->integer('per_page', 10), 1), 30);

        $reviews = $product->reviews()
            ->where('is_approved', true)
            ->orderByDesc('is_verified_purchase')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return response()->json([
            'reviews' => $reviews,
            'summary' => self::buildSummary($product),
        ]);
    }

    public function store(string $slug, Request $request): JsonResponse
    {
        $product = Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        $user = $request->user('sanctum');

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'author_name' => [$user ? 'nullable' : 'required', 'string', 'max:120'],
            'author_city' => ['nullable', 'string', 'max:80'],
            'title' => ['nullable', 'string', 'max:140'],
            'comment' => ['required', 'string', 'min:5', 'max:1500'],
        ]);

        $authorName = ! empty($validated['author_name'])
            ? trim($validated['author_name'])
            : ($user?->name ?? 'Avero Customer');

        $isVerifiedPurchase = false;
        if ($user) {
            $isVerifiedPurchase = OrderItem::query()
                ->where('product_id', $product->id)
                ->whereHas('order', function ($q) use ($user) {
                    $q->where('user_id', $user->id)
                        ->where('status', '!=', 'cancelled');
                })
                ->exists();
        }

        $review = Review::query()->create([
            'product_id' => $product->id,
            'user_id' => $user?->id,
            'author_name' => $authorName,
            'author_city' => ! empty($validated['author_city']) ? trim($validated['author_city']) : null,
            'rating' => (int) $validated['rating'],
            'title' => ! empty($validated['title']) ? trim($validated['title']) : null,
            'comment' => trim($validated['comment']),
            'is_verified_purchase' => $isVerifiedPurchase,
            // Verified buyers publish instantly; everyone else waits for admin approval (anti-spam).
            'is_approved' => $isVerifiedPurchase,
        ]);

        $product->recalculateRatingStats();
        StorefrontCache::flush();

        $product->refresh();

        return response()->json([
            'message' => $review->is_approved
                ? 'Thank you for sharing your review!'
                : 'Thank you! Your review will appear once our team approves it.',
            'pending_approval' => ! $review->is_approved,
            'review' => $review,
            'rating' => $product->rating,
            'reviews_count' => $product->reviews_count,
            'summary' => self::buildSummary($product),
        ], 201);
    }

    public static function buildSummary(Product $product): array
    {
        $rows = $product->reviews()
            ->where('is_approved', true)
            ->selectRaw('rating, COUNT(*) as count')
            ->groupBy('rating')
            ->pluck('count', 'rating')
            ->all();

        $breakdown = [];
        $total = 0;
        for ($star = 5; $star >= 1; $star--) {
            $count = (int) ($rows[$star] ?? 0);
            $breakdown[(string) $star] = $count;
            $total += $count;
        }

        return [
            'average' => (float) $product->rating,
            'total' => $total,
            'breakdown' => $breakdown,
        ];
    }
}
