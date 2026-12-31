<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Product::query()->with([
            'category:id,parent_id,name,name_ar,slug',
            'category.parent:id,name,name_ar,slug',
            'variants' => fn ($q) => $q->orderBy('id'),
        ]);

        if ($request->filled('search')) {
            $search = trim($request->string('search')->toString());
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('name_ar', 'like', "%{$search}%")
                    ->orWhere('subtitle', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', (int) $request->input('category_id'));
        }

        $products = $query->orderByDesc('created_at')->orderByDesc('id')->get();

        return response()->json($products);
    }

    public function store(Request $request): JsonResponse
    {
        $product = DB::transaction(function () use ($request) {
            $data = $this->validateAndPrepareProduct($request);
            $product = Product::query()->create($data);
            $this->syncVariantsFromRequest($product, $request, isCreate: true);

            return $product->fresh([
                'category:id,parent_id,name,name_ar,slug',
                'category.parent:id,name,name_ar,slug',
                'variants' => fn ($q) => $q->orderBy('id'),
            ]);
        });

        StorefrontCache::flush();

        return response()->json($product, 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $product = DB::transaction(function () use ($request, $id) {
            $product = Product::query()->findOrFail($id);
            $data = $this->validateAndPrepareProduct($request, $product);
            $product->update($data);
            $this->syncVariantsFromRequest($product, $request, isCreate: false);

            return $product->fresh([
                'category:id,parent_id,name,name_ar,slug',
                'category.parent:id,name,name_ar,slug',
                'variants' => fn ($q) => $q->orderBy('id'),
            ]);
        });

        StorefrontCache::flush();

        return response()->json($product);
    }

    public function bulkStock(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['integer', 'exists:products,id'],
            'stock_per_variant' => ['required', 'integer', 'min:0', 'max:9999'],
        ]);

        $stock = (int) $validated['stock_per_variant'];
        $ids = array_values(array_unique($validated['product_ids']));

        DB::transaction(function () use ($ids, $stock) {
            ProductVariant::query()
                ->whereIn('product_id', $ids)
                ->update(['stock' => $stock]);

            $products = Product::query()->withCount('variants')->whereIn('id', $ids)->get();
            foreach ($products as $product) {
                if ($product->variants_count > 0) {
                    $product->syncStockFromVariants();
                } else {
                    $product->update(['stock' => $stock]);
                }
            }
        });

        StorefrontCache::flush();

        return response()->json([
            'message' => "Updated stock for ".count($ids)." product(s).",
            'updated_count' => count($ids),
            'stock_per_variant' => $stock,
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $product = Product::query()->findOrFail($id);
        $product->delete();
        StorefrontCache::flush();

        return response()->json([
            'message' => 'Product deleted.',
        ]);
    }

    private function validateAndPrepareProduct(Request $request, ?Product $existing = null): array
    {
        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:160'],
            'name_ar' => ['nullable', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180'],
            'subtitle' => ['nullable', 'string', 'max:220'],
            'subtitle_ar' => ['nullable', 'string', 'max:240'],
            'description' => ['required', 'string'],
            'description_ar' => ['nullable', 'string'],
            'fabric_care' => ['nullable', 'string'],
            'fabric_care_ar' => ['nullable', 'string'],
            'price' => ['required', 'numeric', 'min:0'],
            'compare_at_price' => ['nullable', 'numeric', 'min:0'],
            'stock' => ['required', 'integer', 'min:0'],
            'images' => ['nullable'],
            'image_file' => ['nullable', 'image', 'max:5120'],
            'color_image_files' => ['nullable', 'array'],
            'color_image_files.*' => ['nullable', 'image', 'max:5120'],
            'colors' => ['nullable'],
            'sizes' => ['nullable'],
            'variants' => ['nullable'],
            'is_featured' => ['nullable'],
            'is_bestseller' => ['nullable'],
            'is_active' => ['nullable'],
            'rating' => ['nullable', 'numeric', 'min:1', 'max:5'],
            'reviews_count' => ['nullable', 'integer', 'min:0'],
        ]);

        $baseSlug = Str::slug($validated['slug'] ?? $validated['name']);
        if ($baseSlug === '') {
            $baseSlug = 'avero-product';
        }
        $slug = $this->uniqueSlug($baseSlug, $existing?->id);

        $images = $this->parseJsonOrArray($request->input('images'), $existing?->images ?? []);
        if ($request->hasFile('image_file')) {
            $path = $request->file('image_file')->store('products', 'public');
            array_unshift($images, '/storage/'.$path);
        }
        $images = array_values(array_unique(array_filter($images)));
        if (empty($images)) {
            $images = ['/images/women-warmers.jpg'];
        }

        $colors = $this->parseJsonOrArray($request->input('colors'), $existing?->colors ?? [
            ['name' => 'Terracotta', 'hex' => '#C45D3E'],
            ['name' => 'Oatmeal Cream', 'hex' => '#E5DDD0'],
        ]);

        $sizes = $this->parseJsonOrArray($request->input('sizes'), $existing?->sizes ?? ['One Size']);
        if (empty($sizes)) {
            $sizes = ['One Size'];
        }

        return [
            'category_id' => (int) $validated['category_id'],
            'name' => trim($validated['name']),
            'name_ar' => ! empty($validated['name_ar']) ? trim($validated['name_ar']) : null,
            'slug' => $slug,
            'subtitle' => $validated['subtitle'] ?? null,
            'subtitle_ar' => ! empty($validated['subtitle_ar']) ? trim($validated['subtitle_ar']) : null,
            'description' => $validated['description'],
            'description_ar' => ! empty($validated['description_ar']) ? trim($validated['description_ar']) : null,
            'fabric_care' => $validated['fabric_care'] ?? null,
            'fabric_care_ar' => ! empty($validated['fabric_care_ar']) ? trim($validated['fabric_care_ar']) : null,
            'price' => round((float) $validated['price'], 2),
            'compare_at_price' => isset($validated['compare_at_price']) && $validated['compare_at_price'] !== ''
                ? round((float) $validated['compare_at_price'], 2)
                : null,
            'stock' => (int) $validated['stock'],
            'images' => $images,
            'colors' => $colors,
            'sizes' => array_values(array_filter(array_map('trim', $sizes))),
            'is_featured' => filter_var($request->input('is_featured', $existing?->is_featured ?? false), FILTER_VALIDATE_BOOLEAN),
            'is_bestseller' => filter_var($request->input('is_bestseller', $existing?->is_bestseller ?? false), FILTER_VALIDATE_BOOLEAN),
            'is_active' => filter_var($request->input('is_active', $existing?->is_active ?? true), FILTER_VALIDATE_BOOLEAN),
            'rating' => isset($validated['rating']) ? (float) $validated['rating'] : ($existing?->rating ?? 4.8),
            'reviews_count' => isset($validated['reviews_count']) ? (int) $validated['reviews_count'] : ($existing?->reviews_count ?? 0),
        ];
    }

    private function syncVariantsFromRequest(Product $product, Request $request, bool $isCreate): void
    {
        $rawVariants = $request->input('variants');
        $variantsPayload = null;

        if ($rawVariants !== null && $rawVariants !== '') {
            $variantsPayload = $this->parseJsonOrArray($rawVariants, []);
        } elseif ($isCreate) {
            // Auto-generate variant matrix from colors x sizes on new products
            $colors = is_array($product->colors) && count($product->colors) > 0
                ? $product->colors
                : [['name' => 'Default', 'hex' => '#C45D3E']];
            $sizes = is_array($product->sizes) && count($product->sizes) > 0
                ? $product->sizes
                : ['One Size'];

            $combos = [];
            foreach ($colors as $c) {
                $colorName = is_array($c) ? ($c['name'] ?? 'Default') : (string) $c;
                $colorHex = is_array($c) ? ($c['hex'] ?? '#C45D3E') : '#C45D3E';
                foreach ($sizes as $s) {
                    $combos[] = [
                        'color' => $colorName,
                        'color_hex' => $colorHex,
                        'size' => $s,
                    ];
                }
            }

            $totalStock = max(0, (int) $product->stock);
            $count = max(1, count($combos));
            $baseEach = intdiv($totalStock, $count);
            $remainder = $totalStock % $count;

            $variantsPayload = [];
            foreach ($combos as $idx => $combo) {
                $variantsPayload[] = [
                    'color' => $combo['color'],
                    'color_hex' => $combo['color_hex'],
                    'size' => $combo['size'],
                    'stock' => $baseEach + ($idx < $remainder ? 1 : 0),
                    'is_active' => true,
                ];
            }
        }

        if ($variantsPayload === null) {
            return;
        }

        // Handle optional per-color uploaded images: color_image_keys[i] => color_image_files[i]
        $uploadedColorImages = [];
        $colorKeys = $request->input('color_image_keys', []);
        $colorFiles = $request->file('color_image_files', []);
        if (is_array($colorFiles)) {
            foreach ($colorFiles as $idx => $file) {
                if (! $file || ! $file->isValid()) {
                    continue;
                }
                $colorName = is_array($colorKeys) && isset($colorKeys[$idx])
                    ? trim((string) $colorKeys[$idx])
                    : trim((string) $idx);
                if ($colorName === '') {
                    continue;
                }
                $stored = $file->store('products', 'public');
                $uploadedColorImages[$colorName] = '/storage/'.$stored;
            }
        }

        $keptIds = [];
        foreach ($variantsPayload as $row) {
            if (! is_array($row)) {
                continue;
            }
            $color = trim((string) ($row['color'] ?? 'Default'));
            $size = trim((string) ($row['size'] ?? 'One Size'));
            if ($color === '' || $size === '') {
                continue;
            }

            $existingVariant = null;
            if (! empty($row['id'])) {
                $existingVariant = ProductVariant::query()
                    ->where('product_id', $product->id)
                    ->find($row['id']);
            }
            if (! $existingVariant) {
                $existingVariant = ProductVariant::query()
                    ->where('product_id', $product->id)
                    ->where('color', $color)
                    ->where('size', $size)
                    ->first();
            }

            $requestedSku = strtoupper(trim((string) ($row['sku'] ?? '')));
            $sku = $requestedSku !== ''
                ? $this->uniqueVariantSku($requestedSku, $existingVariant?->id)
                : ($existingVariant?->sku ?: $this->generateVariantSku($product->id, $color, $size, $existingVariant?->id));

            $imageUrl = array_key_exists('image_url', $row)
                ? (trim((string) ($row['image_url'] ?? '')) ?: null)
                : $existingVariant?->image_url;
            if (isset($uploadedColorImages[$color])) {
                $imageUrl = $uploadedColorImages[$color];
            }

            $attributes = [
                'product_id' => $product->id,
                'color' => $color,
                'color_hex' => trim((string) ($row['color_hex'] ?? '#C45D3E')) ?: '#C45D3E',
                'image_url' => $imageUrl,
                'size' => $size,
                'sku' => $sku,
                'stock' => max(0, (int) ($row['stock'] ?? 0)),
                'price_override' => isset($row['price_override']) && $row['price_override'] !== '' && $row['price_override'] !== null
                    ? round((float) $row['price_override'], 2)
                    : null,
                'is_active' => array_key_exists('is_active', $row)
                    ? filter_var($row['is_active'], FILTER_VALIDATE_BOOLEAN)
                    : true,
            ];

            if ($existingVariant) {
                $existingVariant->update($attributes);
                $keptIds[] = $existingVariant->id;
            } else {
                $created = ProductVariant::query()->create($attributes);
                $keptIds[] = $created->id;
            }
        }

        if (! empty($keptIds)) {
            ProductVariant::query()
                ->where('product_id', $product->id)
                ->whereNotIn('id', $keptIds)
                ->delete();
            $product->syncStockFromVariants();
        }
    }

    private function generateVariantSku(int $productId, string $color, string $size, ?int $ignoreVariantId = null): string
    {
        $colorCode = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $color) ?: 'DEF', 0, 3));
        $sizeCode = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $size) ?: 'OS', 0, 4));
        $base = sprintf('AV-%02d-%s-%s', $productId, $colorCode, $sizeCode);

        return $this->uniqueVariantSku($base, $ignoreVariantId);
    }

    private function uniqueVariantSku(string $baseSku, ?int $ignoreVariantId = null): string
    {
        $sku = $baseSku;
        $counter = 2;

        while (
            ProductVariant::query()
                ->where('sku', $sku)
                ->when($ignoreVariantId, fn ($q) => $q->where('id', '!=', $ignoreVariantId))
                ->exists()
        ) {
            $sku = "{$baseSku}-{$counter}";
            $counter++;
        }

        return $sku;
    }

    private function parseJsonOrArray(mixed $value, array $fallback): array
    {
        if (is_array($value)) {
            return $value;
        }
        if (is_string($value) && trim($value) !== '') {
            $decoded = json_decode($value, true);
            if (is_array($decoded)) {
                return $decoded;
            }
            return array_values(array_filter(array_map('trim', explode(',', $value))));
        }
        return $fallback;
    }

    private function uniqueSlug(string $baseSlug, ?int $ignoreId = null): string
    {
        $slug = $baseSlug;
        $counter = 2;

        while (
            Product::query()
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
