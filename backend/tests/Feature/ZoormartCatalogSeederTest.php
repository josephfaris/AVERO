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

    /**
     * Put a product back to how the first import stored it.
     */
    private function asFirstImported(Product $product, float $price, array $sizes): Product
    {
        $product->variants()->delete();
        $product->update([
            'subtitle' => 'Avero Winter Collection — Coming Soon',
            'subtitle_ar' => 'تشكيلة شتاء Avero — متوفرة قريباً',
            'description' => "{$product->name} — crafted for warm indoor comfort during winter. Currently out of stock and restocking soon at Avero.",
            'description_ar' => "{$product->name_ar} — خامة شتوية دافئة ومريحة. غير متوفر حالياً وسيتم توفيره قريباً في Avero.",
            'fabric_care' => 'Machine wash cold on gentle cycle. Do not bleach.',
            'fabric_care_ar' => 'غسيل بارد على دورة لطيفة بدون مبيضات.',
            'price' => $price,
            'sizes' => $sizes,
        ]);
        foreach ($sizes as $size) {
            $product->variants()->create([
                'color' => 'Default', 'color_hex' => '#C45D3E', 'size' => $size,
                'sku' => "AV-ZM-{$product->id}-{$size}", 'stock' => 0, 'is_active' => true,
            ]);
        }

        return $product;
    }

    public function test_rerun_refreshes_untouched_products_and_never_overwrites_admin_changes(): void
    {
        $this->seed(DatabaseSeeder::class);
        $find = fn (string $code) => Product::query()->where('name', 'like', "{$code}%")->firstOrFail();
        $sizes = ['S', 'M', 'L', 'XL'];

        $untouched = $this->asFirstImported($find('PI-1855'), 1689, $sizes);
        $stocked = $this->asFirstImported($find('PR-6610'), 2297, $sizes);
        $repriced = $this->asFirstImported($find('PR-6640'), 1869, $sizes);
        $renamed = $this->asFirstImported($find('SM-6256'), 1949, $sizes);
        $deleted = $find('PI-1400');

        $stocked->variants()->where('size', 'M')->update(['stock' => 7]);
        $stocked->syncStockFromVariants();
        $repriced->update(['price' => 1500]);
        $renamed->update(['name' => 'Red Pajama', 'slug' => 'red-pajama']);
        $deleted->delete();

        $this->seed(ZoormartCatalogSeeder::class);

        $this->assertSame(['M', 'L', 'XL', '2XL'], $untouched->fresh()->sizes);
        $this->assertSame(7, $stocked->fresh()->stock);
        $this->assertSame($sizes, $stocked->fresh()->sizes);
        $this->assertSame(1500.0, $repriced->fresh()->price);
        $this->assertSame('Red Pajama', $renamed->fresh()->name);
        $this->assertSame(48, Product::query()->count());
    }
}
