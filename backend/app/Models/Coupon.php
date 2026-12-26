<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Coupon extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'description',
        'type',
        'value',
        'min_order_amount',
        'max_discount_amount',
        'usage_limit',
        'used_count',
        'starts_at',
        'expires_at',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'float',
            'min_order_amount' => 'float',
            'max_discount_amount' => 'float',
            'usage_limit' => 'integer',
            'used_count' => 'integer',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    /**
     * Coupons a customer can use right now, ignoring the minimum order amount.
     */
    public function scopeUsable(Builder $query): Builder
    {
        $now = now();

        return $query
            ->where('is_active', true)
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>=', $now))
            ->where(fn ($q) => $q->whereNull('usage_limit')->orWhereColumn('used_count', '<', 'usage_limit'));
    }

    /**
     * Return a human-readable validation error if the coupon cannot be applied to the subtotal.
     */
    public function validateForSubtotal(float $subtotal): ?string
    {
        if (! $this->is_active) {
            return 'This promo code is currently inactive.';
        }

        $now = now();
        if ($this->starts_at && $now->lt($this->starts_at)) {
            return 'This promo code is not active yet.';
        }

        if ($this->expires_at && $now->gt($this->expires_at)) {
            return 'This promo code has expired.';
        }

        if ($this->usage_limit !== null && $this->used_count >= $this->usage_limit) {
            return 'This promo code has reached its usage limit.';
        }

        if ($subtotal < (float) $this->min_order_amount) {
            $minFormatted = number_format((float) $this->min_order_amount, 0);

            return "Minimum order of {$minFormatted} EGP is required for {$this->code}.";
        }

        return null;
    }

    /**
     * Calculate the EGP discount for a given order subtotal.
     */
    public function calculateDiscount(float $subtotal): float
    {
        if ($subtotal <= 0) {
            return 0.0;
        }

        if ($this->type === 'percentage') {
            $discount = round($subtotal * ($this->value / 100), 2);
            if ($this->max_discount_amount !== null && $this->max_discount_amount > 0) {
                $discount = min($discount, (float) $this->max_discount_amount);
            }
        } else {
            $discount = round((float) $this->value, 2);
        }

        return max(0.0, min($discount, $subtotal));
    }
}
