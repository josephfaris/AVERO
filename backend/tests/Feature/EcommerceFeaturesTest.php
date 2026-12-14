<?php

namespace Tests\Feature;

use App\Mail\NewOrderAdminMail;
use App\Mail\OrderConfirmationCustomerMail;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class EcommerceFeaturesTest extends TestCase
{
    use RefreshDatabase;

    private function createCatalogFixture(): array
    {
        $admin = User::query()->create([
            'name' => 'Admin User',
            'email' => 'admin@test.local',
            'password' => Hash::make('password123'),
            'is_admin' => true,
        ]);

        $category = Category::query()->create([
            'name' => 'Wearable Blankets',
            'name_ar' => 'بطانيات قابلة للارتداء',
            'slug' => 'wearable-blankets',
            'sort_order' => 1,
        ]);

        $product = Product::query()->create([
            'category_id' => $category->id,
            'name' => 'CloudHug Hoodie',
            'name_ar' => 'هودي كلاود هج',
            'slug' => 'cloudhug-hoodie',
            'subtitle' => 'Warm sherpa hoodie',
            'subtitle_ar' => 'هودي شيربا دافئ',
            'description' => 'Ultra soft winter hoodie.',
            'description_ar' => 'هودي شتوي ناعم جداً.',
            'price' => 1200,
            'stock' => 0,
            'images' => ['/images/wearable-blanket.jpg'],
            'colors' => [
                ['name' => 'Terracotta', 'hex' => '#C45D3E'],
                ['name' => 'Espresso', 'hex' => '#3B2C24'],
            ],
            'sizes' => ['S/M', 'L/XL'],
            'is_featured' => true,
            'is_bestseller' => true,
            'is_active' => true,
            'rating' => 5.0,
            'reviews_count' => 0,
        ]);

        $variantInStock = ProductVariant::query()->create([
            'product_id' => $product->id,
            'color' => 'Terracotta',
            'color_hex' => '#C45D3E',
            'size' => 'S/M',
            'sku' => 'WN-01-TER-SM',
            'stock' => 5,
            'is_active' => true,
        ]);

        $variantOutOfStock = ProductVariant::query()->create([
            'product_id' => $product->id,
            'color' => 'Espresso',
            'color_hex' => '#3B2C24',
            'size' => 'L/XL',
            'sku' => 'WN-01-ESP-LXL',
            'stock' => 0,
            'is_active' => true,
        ]);

        $product->syncStockFromVariants();

        return compact('admin', 'category', 'product', 'variantInStock', 'variantOutOfStock');
    }

    public function test_home_endpoint_returns_consolidated_storefront_payload(): void
    {
        $this->createCatalogFixture();

        $res = $this->getJson('/api/home');

        $res->assertOk()
            ->assertJsonStructure([
                'config' => ['store_name', 'free_shipping_threshold', 'shipping_fee'],
                'categories',
                'bestsellers',
                'featured',
                'reviews',
            ]);
    }

    public function test_customer_auth_addresses_and_order_history(): void
    {
        $register = $this->postJson('/api/auth/register', [
            'name' => 'Nour Customer',
            'email' => 'nour@test.local',
            'phone' => '01011112222',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
        ]);

        $register->assertCreated()->assertJsonStructure(['token', 'user' => ['id', 'email']]);
        $token = $register->json('token');

        $addrRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/customer/addresses', [
                'label' => 'Home',
                'recipient_name' => 'Nour Customer',
                'phone' => '01011112222',
                'governorate' => 'Cairo',
                'address' => '10 Zamalek St',
            ]);

        $addrRes->assertCreated()->assertJsonPath('is_default', true);
        $addrId = $addrRes->json('id');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/customer/addresses')
            ->assertOk()
            ->assertJsonCount(1);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->putJson('/api/auth/profile', [
                'name' => 'Nour Updated',
                'phone' => '01099998888',
            ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Nour Updated');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->deleteJson("/api/customer/addresses/{$addrId}")
            ->assertOk();
    }

    public function test_coupon_validation_checkout_discount_variant_stock_and_queued_emails(): void
    {
        Mail::fake();
        $fixture = $this->createCatalogFixture();
        $product = $fixture['product'];
        $variantInStock = $fixture['variantInStock'];
        $variantOutOfStock = $fixture['variantOutOfStock'];
        $admin = $fixture['admin'];

        Coupon::query()->create([
            'code' => 'WARM15',
            'type' => 'percentage',
            'value' => 15,
            'min_order_amount' => 1000,
            'max_discount_amount' => 300,
            'usage_limit' => 5,
            'is_active' => true,
        ]);

        // Minimum order check
        $this->postJson('/api/coupons/validate', [
            'code' => 'WARM15',
            'subtotal' => 500,
        ])->assertStatus(422);

        // Valid coupon calculation (15% of 2400 = 360, capped at 300)
        $this->postJson('/api/coupons/validate', [
            'code' => 'WARM15',
            'subtotal' => 2400,
        ])->assertOk()->assertJsonPath('discount_amount', 300);

        // Reject out-of-stock variant
        $this->postJson('/api/orders', [
            'customer_name' => 'Guest Buyer',
            'customer_phone' => '01022223333',
            'governorate' => 'Cairo',
            'address' => '5 Maadi St',
            'items' => [
                [
                    'product_id' => $product->id,
                    'variant_id' => $variantOutOfStock->id,
                    'quantity' => 1,
                ],
            ],
        ])->assertStatus(422);

        // Successful guest checkout with promo code + queued mails
        $orderRes = $this->postJson('/api/orders', [
            'customer_name' => 'Guest Buyer',
            'customer_phone' => '01022223333',
            'customer_email' => 'buyer@test.local',
            'governorate' => 'Cairo',
            'address' => '5 Maadi St',
            'coupon_code' => 'WARM15',
            'items' => [
                [
                    'product_id' => $product->id,
                    'variant_id' => $variantInStock->id,
                    'quantity' => 2,
                ],
            ],
        ]);

        $orderRes->assertCreated()
            ->assertJsonPath('order.subtotal', 2400)
            ->assertJsonPath('order.discount_amount', 300)
            ->assertJsonPath('order.shipping_fee', 0)
            ->assertJsonPath('order.total', 2100)
            ->assertJsonPath('email_queued', true);

        $this->assertSame(3, $variantInStock->fresh()->stock);
        $this->assertSame(3, $product->fresh()->stock);
        $this->assertSame(1, Coupon::query()->where('code', 'WARM15')->value('used_count'));

        Mail::assertQueued(NewOrderAdminMail::class);
        Mail::assertQueued(OrderConfirmationCustomerMail::class);

        // Admin cancels order -> restores variant & product stock
        $adminToken = $admin->createToken('test-admin')->plainTextToken;
        $orderId = $orderRes->json('order.id');

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/admin/orders/{$orderId}/status", ['status' => 'cancelled'])
            ->assertOk()
            ->assertJsonPath('order.status', 'cancelled');

        $this->assertSame(5, $variantInStock->fresh()->stock);
        $this->assertSame(5, $product->fresh()->stock);
    }

    public function test_reviews_verified_purchase_rating_recalc_and_admin_moderation(): void
    {
        Mail::fake();
        $fixture = $this->createCatalogFixture();
        $product = $fixture['product'];
        $variant = $fixture['variantInStock'];
        $admin = $fixture['admin'];

        $customer = User::query()->create([
            'name' => 'Verified Buyer',
            'email' => 'verified@test.local',
            'password' => Hash::make('password123'),
            'is_admin' => false,
        ]);
        $custToken = $customer->createToken('test-customer')->plainTextToken;

        // Place an order as authenticated customer so purchase is verified
        $this->withHeader('Authorization', "Bearer {$custToken}")
            ->postJson('/api/orders', [
                'customer_name' => 'Verified Buyer',
                'customer_phone' => '01055556666',
                'governorate' => 'Giza',
                'address' => '12 Dokki St',
                'items' => [
                    ['product_id' => $product->id, 'variant_id' => $variant->id, 'quantity' => 1],
                ],
            ])->assertCreated();

        // Submit verified review (rating 4)
        $rev1 = $this->withHeader('Authorization', "Bearer {$custToken}")
            ->postJson("/api/products/{$product->slug}/reviews", [
                'rating' => 4,
                'author_city' => 'Giza',
                'title' => 'Very cozy',
                'comment' => 'Great fleece quality and fast shipping.',
            ]);

        $rev1->assertCreated()
            ->assertJsonPath('review.is_verified_purchase', true)
            ->assertJsonPath('reviews_count', 1)
            ->assertJsonPath('rating', 4);

        // Submit guest review (rating 2) -> avg becomes 3.0
        $this->flushHeaders();
        $this->app['auth']->forgetGuards();
        $rev2 = $this->postJson("/api/products/{$product->slug}/reviews", [
            'rating' => 2,
            'author_name' => 'Guest Reviewer',
            'comment' => 'Too oversized for my taste.',
        ]);

        $rev2->assertCreated()
            ->assertJsonPath('review.is_verified_purchase', false)
            ->assertJsonPath('reviews_count', 2)
            ->assertJsonPath('rating', 3);

        // Admin hides the 2-star review -> rating recalculates back to 4.0
        $adminToken = $admin->createToken('test-admin')->plainTextToken;
        $rev2Id = $rev2->json('review.id');

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/admin/reviews/{$rev2Id}", ['is_approved' => false])
            ->assertOk()
            ->assertJsonPath('is_approved', false);

        $this->assertSame(1, $product->fresh()->reviews_count);
        $this->assertSame(4.0, $product->fresh()->rating);
    }

    public function test_google_sign_up_sign_in_and_invalid_token_rejection(): void
    {
        config(['services.google.client_id' => 'test-google-client.apps.googleusercontent.com']);

        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::sequence()
                ->push([
                    'aud' => 'test-google-client.apps.googleusercontent.com',
                    'sub' => 'google-sub-12345',
                    'email' => 'sara.google@test.local',
                    'email_verified' => 'true',
                    'name' => 'Sara Google',
                    'picture' => 'https://example.com/sara.jpg',
                ], 200)
                ->push([
                    'aud' => 'test-google-client.apps.googleusercontent.com',
                    'sub' => 'google-sub-99999',
                    'email' => 'existing@test.local',
                    'email_verified' => 'true',
                    'name' => 'Existing User',
                    'picture' => 'https://example.com/existing.jpg',
                ], 200)
                ->push([
                    'aud' => 'wrong-client-id',
                    'sub' => 'google-sub-bad',
                    'email' => 'bad@test.local',
                    'email_verified' => 'true',
                ], 200),
        ]);

        // 1. Sign up with Google creates new user
        $signUp = $this->postJson('/api/auth/google', [
            'credential' => 'valid-id-token-1',
            'mode' => 'register',
        ]);

        $signUp->assertCreated()
            ->assertJsonPath('is_new_user', true)
            ->assertJsonPath('user.email', 'sara.google@test.local')
            ->assertJsonPath('user.has_google', true)
            ->assertJsonPath('user.avatar', 'https://example.com/sara.jpg');

        // 2. Sign in with Google links existing user by email
        User::query()->create([
            'name' => 'Existing User',
            'email' => 'existing@test.local',
            'password' => Hash::make('password123'),
            'is_admin' => false,
        ]);

        $signIn = $this->postJson('/api/auth/google', [
            'credential' => 'valid-id-token-2',
            'mode' => 'login',
        ]);

        $signIn->assertOk()
            ->assertJsonPath('is_new_user', false)
            ->assertJsonPath('user.has_google', true);

        // 3. Mismatched audience rejected with 401
        $this->postJson('/api/auth/google', [
            'credential' => 'wrong-aud-token',
        ])->assertStatus(401);
    }

    public function test_bilingual_home_payload_and_arabic_product_search(): void
    {
        $this->createCatalogFixture();

        $home = $this->getJson('/api/home');
        $home->assertOk()
            ->assertJsonPath('categories.0.name_ar', 'بطانيات قابلة للارتداء')
            ->assertJsonPath('featured.0.name_ar', 'هودي كلاود هج');

        $search = $this->getJson('/api/products?search=' . urlencode('كلاود'));
        $search->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'cloudhug-hoodie');
    }
}
