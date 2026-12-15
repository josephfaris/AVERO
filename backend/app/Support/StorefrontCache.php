<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;

class StorefrontCache
{
    public const SETTINGS_KEY = 'avero:settings';
    public const HOME_KEY = 'avero:home';
    public const CATEGORIES_KEY = 'avero:categories';
    public const SHIPPING_KEY = 'avero:shipping_zones';

    /**
     * Flush all cached storefront payloads after catalog, review, shipping, or setting changes.
     */
    public static function flush(): void
    {
        Cache::forget(self::SETTINGS_KEY);
        Cache::forget(self::HOME_KEY);
        Cache::forget(self::CATEGORIES_KEY);
        Cache::forget(self::SHIPPING_KEY);
    }
}
