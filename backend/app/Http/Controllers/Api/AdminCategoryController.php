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
            ->with('parent:id,name,name_ar,slug')
            ->withCount(['products', 'children'])
            ->orderByRaw('CASE WHEN parent_id IS NULL THEN 0 ELSE 1 END')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return response()->json($categories);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'parent_id' => ['nullable', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:100'],
            'name_ar' => ['nullable', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:400'],
            'description_ar' => ['nullable', 'string', 'max:600'],
            'image' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $parentId = ! empty($validated['parent_id']) ? (int) $validated['parent_id'] : null;
        if ($parentId) {
            $parent = Category::query()->find($parentId);
            if ($parent && $parent->parent_id !== null) {
                return response()->json([
                    'message' => 'Subcategories can only be nested one level under a main category.',
                ], 422);
            }
        }

        $baseSlug = Str::slug($validated['slug'] ?? $validated['name']);
        $slug = $this->uniqueSlug($baseSlug ?: 'category');

        $category = Category::query()->create([
            'parent_id' => $parentId,
            'name' => trim($validated['name']),
            'name_ar' => ! empty($validated['name_ar']) ? trim($validated['name_ar']) : null,
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'description_ar' => ! empty($validated['description_ar']) ? trim($validated['description_ar']) : null,
            'image' => $validated['image'] ?? '/images/women-warmers.jpg',
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
        ]);

        StorefrontCache::flush();

        return response()->json($category->load('parent:id,name,name_ar,slug')->loadCount(['products', 'children']), 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $category = Category::query()->withCount('children')->findOrFail($id);

        $validated = $request->validate([
            'parent_id' => ['nullable', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:100'],
            'name_ar' => ['nullable', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:400'],
            'description_ar' => ['nullable', 'string', 'max:600'],
            'image' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $parentId = ! empty($validated['parent_id']) ? (int) $validated['parent_id'] : null;
        if ($parentId === $category->id) {
            return response()->json([
                'message' => 'A category cannot be its own parent.',
            ], 422);
        }
        if ($parentId) {
            if ($category->children_count > 0) {
                return response()->json([
                    'message' => 'Cannot move a main category that already has subcategories.',
                ], 422);
            }
            $parent = Category::query()->find($parentId);
            if ($parent && $parent->parent_id !== null) {
                return response()->json([
                    'message' => 'Subcategories can only be nested one level under a main category.',
                ], 422);
            }
        }

        $baseSlug = Str::slug($validated['slug'] ?? $validated['name']);
        $slug = $this->uniqueSlug($baseSlug ?: 'category', $category->id);

        $category->update([
            'parent_id' => $parentId,
            'name' => trim($validated['name']),
            'name_ar' => ! empty($validated['name_ar']) ? trim($validated['name_ar']) : null,
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'description_ar' => ! empty($validated['description_ar']) ? trim($validated['description_ar']) : null,
            'image' => $validated['image'] ?? $category->image,
            'sort_order' => (int) ($validated['sort_order'] ?? $category->sort_order),
        ]);

        StorefrontCache::flush();

        return response()->json($category->load('parent:id,name,name_ar,slug')->loadCount(['products', 'children']));
    }

    public function destroy(int $id): JsonResponse
    {
        $category = Category::query()->withCount(['products', 'children'])->findOrFail($id);

        if ($category->children_count > 0) {
            return response()->json([
                'message' => 'Remove or move subcategories before deleting this main category.',
            ], 422);
        }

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
