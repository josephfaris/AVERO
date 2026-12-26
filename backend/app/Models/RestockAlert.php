<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RestockAlert extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'product_variant_id',
        'customer_name',
        'contact',
        'channel',
        'size',
        'notified_at',
    ];

    protected function casts(): array
    {
        return [
            'notified_at' => 'datetime',
        ];
    }

    /**
     * Whether the option the customer asked for can be bought now.
     */
    public function isBackInStock(): bool
    {
        $product = $this->product;
        if (! $product || ! $product->is_active) {
            return false;
        }

        $variants = $product->variants()->where('is_active', true);
        if (! (clone $variants)->exists()) {
            return $product->stock > 0;
        }

        if ($this->product_variant_id) {
            $variants->whereKey($this->product_variant_id);
        } elseif ($this->size) {
            $variants->where('size', $this->size);
        }

        return $variants->where('stock', '>', 0)->exists();
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }
}
