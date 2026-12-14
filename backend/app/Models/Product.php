<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'name',
        'name_ar',
        'slug',
        'subtitle',
        'subtitle_ar',
        'description',
        'description_ar',
        'fabric_care',
        'fabric_care_ar',
        'price',
        'compare_at_price',
        'stock',
        'images',
        'colors',
        'sizes',
        'is_featured',
        'is_bestseller',
        'is_active',
        'rating',
        'reviews_count',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'float',
            'compare_at_price' => 'float',
            'stock' => 'integer',
            'images' => 'array',
            'colors' => 'array',
            'sizes' => 'array',
            'is_featured' => 'boolean',
            'is_bestseller' => 'boolean',
            'is_active' => 'boolean',
            'rating' => 'float',
            'reviews_count' => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    /**
     * Synchronize total product stock (and option lists) from active variants.
     */
    public function syncStockFromVariants(): void
    {
        $activeVariants = $this->variants()->where('is_active', true)->orderBy('id')->get();
        if ($activeVariants->isEmpty()) {
            return;
        }

        $totalStock = (int) $activeVariants->sum('stock');
        $colors = [];
        $seenColors = [];
        $sizes = [];

        foreach ($activeVariants as $variant) {
            if (! isset($seenColors[$variant->color])) {
                $seenColors[$variant->color] = true;
                $colors[] = [
                    'name' => $variant->color,
                    'hex' => $variant->color_hex ?: '#C45D3E',
                ];
            }
            if (! in_array($variant->size, $sizes, true)) {
                $sizes[] = $variant->size;
            }
        }

        $this->forceFill([
            'stock' => $totalStock,
            'colors' => $colors,
            'sizes' => $sizes,
        ])->save();
    }

    /**
     * Recalculate product rating and review count from approved reviews.
     */
    public function recalculateRatingStats(): void
    {
        $stats = $this->reviews()
            ->where('is_approved', true)
            ->selectRaw('COUNT(*) as total, AVG(rating) as avg_rating')
            ->first();

        $count = (int) ($stats->total ?? 0);
        $avg = $count > 0 ? round((float) $stats->avg_rating, 1) : 5.0;

        $this->forceFill([
            'reviews_count' => $count,
            'rating' => $avg,
        ])->save();
    }
}
