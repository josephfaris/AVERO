<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminReviewController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Review::query()->with('product:id,name,slug');

        $status = $request->string('status')->toString();
        if ($status === 'approved') {
            $query->where('is_approved', true);
        } elseif ($status === 'hidden') {
            $query->where('is_approved', false);
        }

        if ($request->filled('search')) {
            $search = trim($request->string('search')->toString());
            $query->where(function ($q) use ($search) {
                $q->where('author_name', 'like', "%{$search}%")
                    ->orWhere('title', 'like', "%{$search}%")
                    ->orWhere('comment', 'like', "%{$search}%")
                    ->orWhereHas('product', fn ($pq) => $pq->where('name', 'like', "%{$search}%"));
            });
        }

        $reviews = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(20);

        return response()->json($reviews);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $review = Review::query()->with('product:id,name,slug')->findOrFail($id);

        $validated = $request->validate([
            'is_approved' => ['required', 'boolean'],
        ]);

        $review->update(['is_approved' => (bool) $validated['is_approved']]);
        $review->product?->recalculateRatingStats();
        StorefrontCache::flush();

        return response()->json($review->fresh('product:id,name,slug'));
    }

    public function destroy(int $id): JsonResponse
    {
        $review = Review::query()->findOrFail($id);
        $product = $review->product;
        $review->delete();

        $product?->recalculateRatingStats();
        StorefrontCache::flush();

        return response()->json([
            'message' => 'Review deleted.',
        ]);
    }
}
