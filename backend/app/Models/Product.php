<?php

namespace App\Models;

use App\Jobs\SendRestockAlert;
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

    protected static function booted(): void
    {
        static::updated(function (Product $product) {
            if ($product->wasChanged('stock')) {
                $product->queueRestockAlerts();
            }
        });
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

    public function restockAlerts(): HasMany
    {
        return $this->hasMany(RestockAlert::class);
    }

    /**
     * Queue a message for every waiting customer whose option is available again.
     */
    public function queueRestockAlerts(): void
    {
        if ($this->stock <= 0 || ! $this->is_active) {
            return;
        }

        $this->restockAlerts()->whereNull('notified_at')->each(function (RestockAlert $alert) {
            if ($alert->isBackInStock()) {
                SendRestockAlert::dispatch($alert->id)->afterCommit();
            }
        });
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
        $colorsByName = [];
        $sizes = [];

        foreach ($activeVariants as $variant) {
            if (! isset($colorsByName[$variant->color])) {
                $colorsByName[$variant->color] = [
                    'name' => $variant->color,
                    'hex' => $variant->color_hex ?: '#C45D3E',
                ];
            }
            if (! empty($variant->image_url) && empty($colorsByName[$variant->color]['image_url'])) {
                $colorsByName[$variant->color]['image_url'] = $variant->image_url;
            }
            if (! in_array($variant->size, $sizes, true)) {
                $sizes[] = $variant->size;
            }
        }

        $colors = array_values($colorsByName);

        $this->forceFill([
            'stock' => $totalStock,
            'colors' => $colors,
            'sizes' => $sizes,
        ])->save();

        $this->queueRestockAlerts();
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
