<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class OrderPhoneTest extends TestCase
{
    use RefreshDatabase;

    private function order(string $phone)
    {
        Mail::fake();
        $category = Category::query()->firstOrCreate(['slug' => 'c'], ['name' => 'C']);
        $product = Product::query()->firstOrCreate(['slug' => 'p'], [
            'category_id' => $category->id, 'name' => 'P', 'description' => 'd', 'price' => 100, 'stock' => 5,
            'images' => [], 'colors' => [], 'sizes' => [],
        ]);

        return $this->postJson('/api/orders', [
            'customer_name' => 'A', 'customer_phone' => $phone, 'governorate' => 'Cairo', 'address' => 'x',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);
    }

    public function test_arabic_digits_are_stored_as_latin_and_track_either_way(): void
    {
        $order = $this->order('٠١٠١٢٣٤٥٦٧٨')->assertCreated()->json('order');
        $this->assertSame('01012345678', $order['customer_phone']);

        foreach (['01012345678', '٠١٠١٢٣٤٥٦٧٨'] as $phone) {
            $this->getJson('/api/orders/track?'.http_build_query(['order_number' => $order['order_number'], 'phone' => $phone]))->assertOk();
        }
        $this->getJson('/api/orders/track?'.http_build_query(['order_number' => $order['order_number'], 'phone' => 'abc']))->assertNotFound();
    }

    public function test_junk_phone_is_refused(): void
    {
        foreach (['abc', '12345', '0101234567890123'] as $phone) {
            $this->order($phone)->assertStatus(422)->assertJsonValidationErrors('customer_phone');
        }
    }
}
