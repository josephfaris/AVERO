<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductVariant;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\ZoormartCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ZoormartCatalogSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_is_out_of_stock_with_real_options_and_rerun_adds_no_duplicates(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(49, Product::query()->count());
        $this->assertSame(0, (int) ProductVariant::query()->sum('stock'));

        $plusSize = Product::query()->where('name', 'like', 'CO-0836%')->firstOrFail();
        $this->assertSame(['3XL', '4XL', '5XL'], $plusSize->sizes);

        $variantCount = ProductVariant::query()->count();
        $this->seed(ZoormartCatalogSeeder::class);

        $this->assertSame(49, Product::query()->count());
        $this->assertSame($variantCount, ProductVariant::query()->count());
    }

    public function test_rerun_refreshes_untouched_placeholders_but_keeps_edited_products(): void
    {
        $this->seed(DatabaseSeeder::class);
        [$untouched, $stocked] = Product::query()->whereDoesntHave('orderItems')->orderBy('id')->take(2)->get()->all();

        foreach ([[$untouched, 0], [$stocked, 7]] as [$product, $stock]) {
            $product->variants()->delete();
            $product->update(['subtitle' => 'Avero Winter Collection — Coming Soon']);
            $product->variants()->create([
                'color' => 'Default', 'color_hex' => '#C45D3E', 'size' => 'M',
                'sku' => "AV-ZM-{$product->id}-M", 'stock' => $stock, 'is_active' => true,
            ]);
        }

        $this->seed(ZoormartCatalogSeeder::class);

        $this->assertNotSame('Avero Winter Collection — Coming Soon', $untouched->fresh()->subtitle);
        $this->assertFalse($untouched->variants()->where('color', 'Default')->exists());
        $this->assertSame(7, (int) $stocked->variants()->sum('stock'));
        $this->assertSame('Avero Winter Collection — Coming Soon', $stocked->fresh()->subtitle);
    }
}
