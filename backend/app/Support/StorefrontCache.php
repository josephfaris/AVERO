<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;

class StorefrontCache
{
    public const SETTINGS_KEY = 'warmnest:settings';
    public const HOME_KEY = 'warmnest:home';
    public const CATEGORIES_KEY = 'warmnest:categories';

    /**
     * Flush all cached storefront payloads after catalog, review, or setting changes.
     */
    public static function flush(): void
    {
        Cache::forget(self::SETTINGS_KEY);
        Cache::forget(self::HOME_KEY);
        Cache::forget(self::CATEGORIES_KEY);
    }
}
