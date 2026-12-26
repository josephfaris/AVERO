<?php

namespace Tests\Feature;

use App\Jobs\SendOrderWhatsAppConfirmation;
use App\Jobs\SendRestockAlert;
use App\Mail\BackInStockMail;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\RestockAlert;
use App\Models\Review;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class LaunchReadinessTest extends TestCase
{
    use RefreshDatabase;

    private function soldOutProduct(): Product
    {
        $category = Category::query()->create(['name' => 'Women', 'slug' => 'women', 'sort_order' => 1]);
        $product = Product::query()->create([
            'category_id' => $category->id, 'name' => 'Plush Robe', 'name_ar' => 'روب', 'slug' => 'plush-robe',
            'description' => 'Warm.', 'price' => 900, 'stock' => 0, 'images' => [], 'colors' => [], 'sizes' => [],
        ]);
        foreach (['M', 'L'] as $size) {
            $product->variants()->create(['color' => 'Red', 'size' => $size, 'sku' => "T-{$size}", 'stock' => 0]);
        }
        $product->syncStockFromVariants();

        return $product;
    }

    private function enableWhatsApp(): void
    {
        config(['services.evolution.url' => 'http://evolution.test', 'services.evolution.api_key' => 'key', 'services.evolution.safe_gap_seconds' => 0]);
        Http::fake(['evolution.test/*' => Http::response(['ok' => true])]);
    }

    public function test_live_store_seed_has_no_demo_customer_orders_reviews_or_whatsapp_number(): void
    {
        $this->app['env'] = 'production';
        $this->artisan('db:seed', ['--class' => DatabaseSeeder::class, '--force' => true])->assertExitCode(0);

        $this->assertSame(0, Order::query()->count());
        $this->assertSame(0, Review::query()->count());
        $this->assertSame(1, User::query()->count());
        $this->assertSame('', (string) Setting::getValue('whatsapp_number'));
        $this->assertSame(49, Product::query()->count());
    }

    public function test_restock_messages_go_only_to_customers_whose_size_is_back_and_only_once(): void
    {
        $this->enableWhatsApp();
        Mail::fake();
        $product = $this->soldOutProduct();
        $size = fn (string $s) => $product->variants()->where('size', $s)->first();

        foreach ([['01011112222', 'M'], ['buyer@example.com', 'M'], ['01033334444', 'L']] as [$contact, $wanted]) {
            $this->postJson('/api/products/plush-robe/notify', [
                'contact' => $contact, 'variant_id' => $size($wanted)->id, 'size' => $wanted,
            ])->assertCreated();
        }

        $size('M')->update(['stock' => 3]);
        $product->fresh()->syncStockFromVariants();
        $product->fresh()->syncStockFromVariants();

        Http::assertSentCount(1);
        Http::assertSent(fn (Request $r) => $r['number'] === '201011112222' && str_contains($r['text'], '/product/plush-robe'));
        Mail::assertSent(BackInStockMail::class, 1);
        $this->assertSame(['01033334444'], RestockAlert::query()->whereNull('notified_at')->pluck('contact')->all());
        $this->assertStringContainsString('Plush Robe', (new BackInStockMail(RestockAlert::query()->first(), 'https://x.test'))->render());

        // Signing up again waits for the next restock
        $this->postJson('/api/products/plush-robe/notify', ['contact' => '01011112222', 'variant_id' => $size('M')->id, 'size' => 'M'])->assertCreated();
        $this->assertSame(2, RestockAlert::query()->whereNull('notified_at')->count());
    }

    public function test_admin_stock_edit_and_bulk_stock_queue_restock_alerts(): void
    {
        $product = $this->soldOutProduct();
        $wait = fn (string $contact) => RestockAlert::query()->create(['product_id' => $product->id, 'contact' => $contact, 'channel' => 'phone', 'size' => 'M']);
        $first = $wait('01011112222');
        User::query()->create(['name' => 'A', 'email' => 'a@test.local', 'password' => bcrypt('password123'), 'is_admin' => true]);
        $token = $this->postJson('/api/admin/login', ['email' => 'a@test.local', 'password' => 'password123'])->assertOk()->json('token');

        Queue::fake();
        $this->withToken($token)->putJson("/api/admin/products/{$product->id}", [
            'category_id' => $product->category_id, 'name' => 'Plush Robe', 'description' => 'Warm.', 'price' => 900, 'stock' => 4,
            'variants' => $product->variants->map(fn ($v) => [...$v->only('id', 'color', 'size', 'sku'), 'stock' => 2])->all(),
        ])->assertOk();
        Queue::assertPushed(SendRestockAlert::class, 1);

        Queue::fake();
        $first->delete();
        $wait('01055556666');
        $this->withToken($token)->patchJson('/api/admin/products/bulk-stock', ['product_ids' => [$product->id], 'stock_per_variant' => 5])->assertOk();
        Queue::assertPushed(SendRestockAlert::class, 1);
    }

    public function test_orders_placed_together_all_get_their_whatsapp_confirmation(): void
    {
        $this->enableWhatsApp();
        config(['services.evolution.safe_gap_seconds' => 1, 'queue.default' => 'database']);
        Setting::setValue('whatsapp_auto_confirm', '1');
        Setting::setValue('whatsapp_notify_admin', '0');

        for ($i = 1; $i <= 6; $i++) {
            $order = Order::query()->create([
                'order_number' => "AV-T-{$i}", 'customer_name' => 'C', 'customer_phone' => "0101111222{$i}", 'governorate' => 'Cairo',
                'address' => 'Street', 'subtotal' => 100, 'shipping_fee' => 0, 'total' => 100, 'status' => 'pending', 'payment_method' => 'cod',
            ]);
            SendOrderWhatsAppConfirmation::dispatch($order->id);
        }

        $deadline = time() + 25;
        while (DB::table('jobs')->exists() && time() < $deadline) {
            $this->artisan('queue:work', ['--stop-when-empty' => true, '--tries' => 3, '--sleep' => 0]);
            usleep(100000);
        }

        Http::assertSentCount(6);
        $this->assertSame(6, Order::query()->where('whatsapp_status', 'sent')->count());
        $this->assertSame(0, DB::table('failed_jobs')->count());
    }
}
