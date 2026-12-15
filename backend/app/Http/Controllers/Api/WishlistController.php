<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\WishlistItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WishlistController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json($this->buildPayload($request->user()->id));
    }

    public function toggle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
        ]);

        $userId = $request->user()->id;
        $productId = (int) $validated['product_id'];

        $existing = WishlistItem::query()
            ->where('user_id', $userId)
            ->where('product_id', $productId)
            ->first();

        if ($existing) {
            $existing->delete();
            $wished = false;
        } else {
            WishlistItem::query()->create([
                'user_id' => $userId,
                'product_id' => $productId,
            ]);
            $wished = true;
        }

        $productIds = WishlistItem::query()
            ->where('user_id', $userId)
            ->orderByDesc('id')
            ->pluck('product_id')
            ->all();

        return response()->json([
            'wished' => $wished,
            'product_ids' => $productIds,
        ]);
    }

    public function sync(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_ids' => ['present', 'array', 'max:100'],
            'product_ids.*' => ['integer'],
        ]);

        $userId = $request->user()->id;
        $validIds = Product::query()
            ->whereIn('id', $validated['product_ids'])
            ->where('is_active', true)
            ->pluck('id')
            ->all();

        foreach ($validIds as $productId) {
            WishlistItem::query()->firstOrCreate([
                'user_id' => $userId,
                'product_id' => $productId,
            ]);
        }

        return response()->json($this->buildPayload($userId));
    }

    public function destroy(Request $request, int $productId): JsonResponse
    {
        $userId = $request->user()->id;

        WishlistItem::query()
            ->where('user_id', $userId)
            ->where('product_id', $productId)
            ->delete();

        $productIds = WishlistItem::query()
            ->where('user_id', $userId)
            ->orderByDesc('id')
            ->pluck('product_id')
            ->all();

        return response()->json([
            'message' => 'Removed from wishlist.',
            'product_ids' => $productIds,
        ]);
    }

    private function buildPayload(int $userId): array
    {
        $wishlistRows = WishlistItem::query()
            ->where('user_id', $userId)
            ->orderByDesc('id')
            ->with([
                'product' => fn ($q) => $q
                    ->where('is_active', true)
                    ->with([
                        'category:id,name,name_ar,slug',
                        'variants' => fn ($vq) => $vq->where('is_active', true)->orderBy('id'),
                    ]),
            ])
            ->get();

        $products = $wishlistRows
            ->pluck('product')
            ->filter()
            ->values();

        return [
            'products' => $products,
            'product_ids' => $products->pluck('id')->all(),
        ];
    }
}
