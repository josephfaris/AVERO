<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminCategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = Category::query()
            ->withCount('products')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return response()->json($categories);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'name_ar' => ['nullable', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:400'],
            'description_ar' => ['nullable', 'string', 'max:600'],
            'image' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $baseSlug = Str::slug($validated['slug'] ?? $validated['name']);
        $slug = $this->uniqueSlug($baseSlug ?: 'category');

        $category = Category::query()->create([
            'name' => trim($validated['name']),
            'name_ar' => ! empty($validated['name_ar']) ? trim($validated['name_ar']) : null,
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'description_ar' => ! empty($validated['description_ar']) ? trim($validated['description_ar']) : null,
            'image' => $validated['image'] ?? '/images/wearable-blanket.jpg',
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
        ]);

        StorefrontCache::flush();

        return response()->json($category->loadCount('products'), 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $category = Category::query()->findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'name_ar' => ['nullable', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:400'],
            'description_ar' => ['nullable', 'string', 'max:600'],
            'image' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $baseSlug = Str::slug($validated['slug'] ?? $validated['name']);
        $slug = $this->uniqueSlug($baseSlug ?: 'category', $category->id);

        $category->update([
            'name' => trim($validated['name']),
            'name_ar' => ! empty($validated['name_ar']) ? trim($validated['name_ar']) : null,
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'description_ar' => ! empty($validated['description_ar']) ? trim($validated['description_ar']) : null,
            'image' => $validated['image'] ?? $category->image,
            'sort_order' => (int) ($validated['sort_order'] ?? $category->sort_order),
        ]);

        StorefrontCache::flush();

        return response()->json($category->loadCount('products'));
    }

    public function destroy(int $id): JsonResponse
    {
        $category = Category::query()->withCount('products')->findOrFail($id);

        if ($category->products_count > 0) {
            return response()->json([
                'message' => 'Move or delete products in this category before removing it.',
            ], 422);
        }

        $category->delete();
        StorefrontCache::flush();

        return response()->json([
            'message' => 'Category deleted.',
        ]);
    }

    private function uniqueSlug(string $baseSlug, ?int $ignoreId = null): string
    {
        $slug = $baseSlug;
        $counter = 2;

        while (
            Category::query()
                ->where('slug', $slug)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
