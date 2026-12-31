<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Support\StorefrontCache;
use Database\Seeders\ZoormartCatalogSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Brings the catalog photos of an existing store up to date. Writes only products.images,
 * product_variants.image_url and the photo inside products.colors: never stock or prices.
 */
class SyncCatalogImages extends Command
{
    protected $signature = 'avero:sync-catalog-images {--dry-run : List the changes without saving them}';

    protected $description = 'Update catalog and color photos without touching stock, prices or photos uploaded in the admin';

    public function handle(): int
    {
        $save = ! $this->option('dry-run');
        $changes = 0;

        DB::transaction(function () use ($save, &$changes) {
            foreach (ZoormartCatalogSeeder::items() as $entry) {
                $slug = Str::slug($entry['name']);
                $product = Product::query()->where('slug', $slug)->first();
                if (! $product) {
                    $this->warn("SKIP {$slug}: not in the store");

                    continue;
                }

                $current = $product->images ?? [];
                $updates = [];
                if ($current !== [$entry['img']]) {
                    if (count($current) > 1 || ! $this->isBundled($current[0] ?? null)) {
                        $this->warn("SKIP {$slug}: photo set in the admin");
                    } else {
                        $this->line("{$slug}: ".($current[0] ?? 'none')." -> {$entry['img']}");
                        $updates['images'] = [$entry['img']];
                        $changes++;
                    }
                }

                $colors = $product->colors ?? [];
                foreach (ZoormartCatalogSeeder::COLOR_IMAGES[$slug] ?? [] as $color => $image) {
                    $variants = $product->variants()->where('color', $color)->get();
                    if ($variants->isEmpty()) {
                        continue;
                    }
                    if ($variants->contains(fn ($variant) => ! $this->isBundled($variant->image_url))) {
                        $this->warn("SKIP {$slug} / {$color}: photo set in the admin");

                        continue;
                    }
                    if ($variants->contains(fn ($variant) => $variant->image_url !== $image)) {
                        $this->line("{$slug} / {$color}: {$image}");
                        $changes++;
                        if ($save) {
                            $product->variants()->where('color', $color)->update(['image_url' => $image]);
                        }
                    }
                    foreach ($colors as $index => $option) {
                        if (($option['name'] ?? null) === $color) {
                            $colors[$index]['image_url'] = $image;
                        }
                    }
                }
                if ($colors !== ($product->colors ?? [])) {
                    $updates['colors'] = $colors;
                }

                if ($save && $updates !== []) {
                    $product->update($updates);
                }
            }
        });

        if ($save) {
            StorefrontCache::flush();
        }
        $this->info($save ? "{$changes} photo changes saved." : "{$changes} photo changes found, nothing saved.");

        return self::SUCCESS;
    }

    /** True when there is no photo or it ships with the code, so replacing it loses nothing the admin uploaded. */
    private function isBundled(?string $path): bool
    {
        return $path === null || $path === '' || str_starts_with($path, '/images/');
    }
}
