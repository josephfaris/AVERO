<?php

namespace App\Models;

use App\Support\StorefrontCache;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;

class ShippingZone extends Model
{
    use HasFactory;

    protected $fillable = [
        'governorate',
        'name_ar',
        'shipping_fee',
        'estimated_days',
        'estimated_days_ar',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'shipping_fee' => 'float',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public static function getAllCached(): Collection
    {
        return Cache::remember(StorefrontCache::SHIPPING_KEY, 300, function () {
            return static::query()
                ->orderBy('sort_order')
                ->orderBy('governorate')
                ->get();
        });
    }

    /**
     * Resolve shipping fee and matching zone for a governorate.
     */
    public static function resolveFeeForGovernorate(string $governorate): array
    {
        $normalized = trim($governorate);
        $zone = static::query()->where('governorate', $normalized)->first();

        if (! $zone) {
            $zone = static::query()
                ->whereRaw('LOWER(governorate) = ?', [strtolower($normalized)])
                ->first();
        }

        if ($zone && ! $zone->is_active) {
            throw ValidationException::withMessages([
                'governorate' => ["Shipping to {$zone->governorate} is currently unavailable."],
            ]);
        }

        $fallbackFee = (float) Setting::getValue('shipping_fee', 85);
        $fee = $zone ? (float) $zone->shipping_fee : $fallbackFee;

        return [
            'shipping_fee' => round($fee, 2),
            'zone' => $zone,
        ];
    }
}
