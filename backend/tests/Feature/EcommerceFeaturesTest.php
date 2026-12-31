<?php

namespace Tests\Feature;

use App\Mail\NewOrderAdminMail;
use App\Mail\OrderConfirmationCustomerMail;
use App\Mail\PasswordResetMail;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Setting;
use App\Models\ShippingZone;
use App\Models\User;
use Database\Seeders\ShippingZoneSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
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
            'sku' => 'AV-01-TER-SM',
            'stock' => 5,
            'is_active' => true,
        ]);

        $variantOutOfStock = ProductVariant::query()->create([
            'product_id' => $product->id,
            'color' => 'Espresso',
            'color_hex' => '#3B2C24',
            'size' => 'L/XL',
            'sku' => 'AV-01-ESP-LXL',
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
                'config' => ['store_name', 'shipping_fee'],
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
        config(['mail.admin_address' => 'orders@test.local']);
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
            ->assertJsonPath('order.shipping_fee', 85)
            ->assertJsonPath('order.total', 2185)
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

        // Submit guest review (rating 2) -> held for moderation, stats unchanged
        $this->flushHeaders();
        $this->app['auth']->forgetGuards();
        $rev2 = $this->postJson("/api/products/{$product->slug}/reviews", [
            'rating' => 2,
            'author_name' => 'Guest Reviewer',
            'comment' => 'Too oversized for my taste.',
        ]);

        $rev2->assertCreated()
            ->assertJsonPath('review.is_verified_purchase', false)
            ->assertJsonPath('review.is_approved', false)
            ->assertJsonPath('pending_approval', true)
            ->assertJsonPath('reviews_count', 1)
            ->assertJsonPath('rating', 4);

        // Pending reviews are not public
        $this->getJson("/api/products/{$product->slug}/reviews")
            ->assertOk()
            ->assertJsonCount(1, 'reviews.data');

        // Admin approves the 2-star review -> avg becomes 3.0
        $adminToken = $admin->createToken('test-admin', ['admin'])->plainTextToken;
        $rev2Id = $rev2->json('review.id');

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/admin/reviews/{$rev2Id}", ['is_approved' => true])
            ->assertOk()
            ->assertJsonPath('is_approved', true);

        $this->assertSame(2, $product->fresh()->reviews_count);
        $this->assertSame(3.0, $product->fresh()->rating);

        // Admin hides it again -> rating recalculates back to 4.0

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/admin/reviews/{$rev2Id}", ['is_approved' => false])
            ->assertOk()
            ->assertJsonPath('is_approved', false);

        $this->assertSame(1, $product->fresh()->reviews_count);
        $this->assertSame(4.0, $product->fresh()->rating);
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

    public function test_forgot_and_reset_password_flow(): void
    {
        Mail::fake();

        $user = User::query()->create([
            'name' => 'Reset Tester',
            'email' => 'reset@test.local',
            'password' => Hash::make('oldpass123'),
            'is_admin' => false,
        ]);

        // Request reset link
        $this->postJson('/api/auth/forgot-password', [
            'email' => 'reset@test.local',
        ])->assertOk();

        $capturedResetUrl = '';
        Mail::assertQueued(PasswordResetMail::class, function (PasswordResetMail $mail) use ($user, &$capturedResetUrl) {
            $capturedResetUrl = $mail->resetUrl;

            return $mail->hasTo($user->email);
        });

        parse_str((string) parse_url($capturedResetUrl, PHP_URL_QUERY), $query);
        $this->assertArrayHasKey('token', $query);

        // Reset password
        $this->postJson('/api/auth/reset-password', [
            'email' => 'reset@test.local',
            'token' => $query['token'],
            'password' => 'newpass1234',
            'password_confirmation' => 'newpass1234',
        ])->assertOk();

        // Old password fails, new password succeeds
        $this->postJson('/api/auth/login', [
            'email' => 'reset@test.local',
            'password' => 'oldpass123',
        ])->assertStatus(401);

        $this->postJson('/api/auth/login', [
            'email' => 'reset@test.local',
            'password' => 'newpass1234',
        ])->assertOk()->assertJsonStructure(['token', 'user']);

        // Reusing same token fails
        $this->postJson('/api/auth/reset-password', [
            'email' => 'reset@test.local',
            'token' => $query['token'],
            'password' => 'another1234',
            'password_confirmation' => 'another1234',
        ])->assertStatus(422);
    }

    public function test_customer_wishlist_toggle_sync_and_remove(): void
    {
        $fixture = $this->createCatalogFixture();
        $product = $fixture['product'];

        $customer = User::query()->create([
            'name' => 'Wishlist Buyer',
            'email' => 'wish@test.local',
            'password' => Hash::make('password123'),
            'is_admin' => false,
        ]);
        $token = $customer->createToken('test-wish')->plainTextToken;

        // Toggle on
        $this->withToken($token)
            ->postJson('/api/customer/wishlist/toggle', ['product_id' => $product->id])
            ->assertOk()
            ->assertJsonPath('wished', true)
            ->assertJsonPath('product_ids', [$product->id]);

        // Index returns full product with category and variants
        $this->withToken($token)
            ->getJson('/api/customer/wishlist')
            ->assertOk()
            ->assertJsonCount(1, 'products')
            ->assertJsonPath('products.0.slug', $product->slug);

        // Toggle off
        $this->withToken($token)
            ->postJson('/api/customer/wishlist/toggle', ['product_id' => $product->id])
            ->assertOk()
            ->assertJsonPath('wished', false)
            ->assertJsonPath('product_ids', []);

        // Sync + delete
        $this->withToken($token)
            ->postJson('/api/customer/wishlist/sync', ['product_ids' => [$product->id]])
            ->assertOk()
            ->assertJsonPath('product_ids', [$product->id]);

        $this->withToken($token)
            ->deleteJson("/api/customer/wishlist/{$product->id}")
            ->assertOk()
            ->assertJsonPath('product_ids', []);
    }

    public function test_variable_shipping_fees_per_governorate_and_admin_bulk_update(): void
    {
        Mail::fake();
        $fixture = $this->createCatalogFixture();
        $product = $fixture['product'];
        $variant = $fixture['variantInStock'];
        $admin = $fixture['admin'];

        (new ShippingZoneSeeder())->run();

        $cairo = ShippingZone::query()->where('governorate', 'Cairo')->firstOrFail();
        $aswan = ShippingZone::query()->where('governorate', 'Aswan')->firstOrFail();
        $northSinai = ShippingZone::query()->where('governorate', 'North Sinai')->firstOrFail();

        $adminToken = $admin->createToken('test-admin-shipping')->plainTextToken;

        // Admin updates Cairo=55, Aswan=115, pauses North Sinai
        $this->withToken($adminToken)
            ->putJson('/api/admin/shipping-zones/bulk', [
                'zones' => [
                    [
                        'id' => $cairo->id,
                        'shipping_fee' => 55,
                        'estimated_days' => '1–2 days',
                        'estimated_days_ar' => '1–2 يوم',
                        'is_active' => true,
                    ],
                    [
                        'id' => $aswan->id,
                        'shipping_fee' => 115,
                        'estimated_days' => '3–5 days',
                        'estimated_days_ar' => '3–5 أيام',
                        'is_active' => true,
                    ],
                    [
                        'id' => $northSinai->id,
                        'shipping_fee' => 130,
                        'estimated_days' => '4–6 days',
                        'estimated_days_ar' => '4–6 أيام',
                        'is_active' => false,
                    ],
                ],
            ])
            ->assertOk();

        // Public /api/shipping-zones excludes paused North Sinai
        $zonesRes = $this->getJson('/api/shipping-zones')->assertOk();
        $this->assertFalse(collect($zonesRes->json())->contains('governorate', 'North Sinai'));

        // Order to Cairo gets 55 EGP shipping
        $this->postJson('/api/orders', [
            'customer_name' => 'Cairo Buyer',
            'customer_phone' => '01011111111',
            'governorate' => 'Cairo',
            'address' => '10 Nasr City',
            'items' => [['product_id' => $product->id, 'variant_id' => $variant->id, 'quantity' => 1]],
        ])->assertCreated()
            ->assertJsonPath('order.shipping_fee', 55)
            ->assertJsonPath('order.total', 1255);

        // Order to Aswan gets 115 EGP shipping
        $this->postJson('/api/orders', [
            'customer_name' => 'Aswan Buyer',
            'customer_phone' => '01022222222',
            'governorate' => 'Aswan',
            'address' => 'Corniche Aswan',
            'items' => [['product_id' => $product->id, 'variant_id' => $variant->id, 'quantity' => 1]],
        ])->assertCreated()
            ->assertJsonPath('order.shipping_fee', 115)
            ->assertJsonPath('order.total', 1315);

        // Order to paused North Sinai is rejected with 422
        $this->postJson('/api/orders', [
            'customer_name' => 'Sinai Buyer',
            'customer_phone' => '01033333333',
            'governorate' => 'North Sinai',
            'address' => 'Al Arish',
            'items' => [['product_id' => $product->id, 'variant_id' => $variant->id, 'quantity' => 1]],
        ])->assertStatus(422);

        // A large order still pays the governorate rate: no automatic free shipping
        $this->postJson('/api/orders', [
            'customer_name' => 'Large Order Buyer',
            'customer_phone' => '01044444444',
            'governorate' => 'Aswan',
            'address' => 'Aswan Center',
            'items' => [['product_id' => $product->id, 'variant_id' => $variant->id, 'quantity' => 2]],
        ])->assertCreated()
            ->assertJsonPath('order.shipping_fee', 115)
            ->assertJsonPath('order.total', 2515);
    }

    public function test_free_shipping_announcement_is_replaced_but_custom_text_is_kept(): void
    {
        $migration = require database_path('migrations/2026_12_27_100001_remove_free_shipping_announcement.php');

        Setting::setValue('announcement_text', 'Free Shipping across Egypt on orders over 2,000 EGP • Cash on Delivery Available');
        Setting::setValue('announcement_text_ar', 'خصومات الشتاء بدأت');
        $migration->up();

        $this->getJson('/api/home')
            ->assertOk()
            ->assertJsonPath('config.announcement_text', 'Delivery to all Egyptian governorates • Cash on Delivery Available')
            ->assertJsonPath('config.announcement_text_ar', 'خصومات الشتاء بدأت')
            ->assertJsonMissingPath('config.free_shipping_threshold');
    }

    public function test_customer_tokens_cannot_reach_admin_routes_even_for_admin_accounts(): void
    {
        $admin = User::query()->create([
            'name' => 'Store Admin',
            'email' => 'boss@test.local',
            'password' => Hash::make('password123'),
            'is_admin' => true,
        ]);

        // Customer login (same flow Google sign-in uses) issues a customer-only token
        $customerToken = $this->postJson('/api/auth/login', [
            'email' => 'boss@test.local',
            'password' => 'password123',
        ])->assertOk()->json('token');

        $this->withHeader('Authorization', "Bearer {$customerToken}")
            ->getJson('/api/admin/dashboard')
            ->assertForbidden();

        $this->flushHeaders();
        $this->app['auth']->forgetGuards();

        // Admin login issues a token that unlocks the admin panel
        $adminToken = $this->postJson('/api/admin/login', [
            'email' => 'boss@test.local',
            'password' => 'password123',
        ])->assertOk()->json('token');

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/admin/dashboard')
            ->assertOk();
    }

    public function test_variant_color_images_sync_to_product_colors_and_storefront_payload(): void
    {
        $fixture = $this->createCatalogFixture();
        $product = $fixture['product'];
        $admin = $fixture['admin'];
        $adminToken = $admin->createToken('test-admin-color-img', ['admin'])->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson("/api/admin/products/{$product->id}", [
                'category_id' => $product->category_id,
                'name' => $product->name,
                'description' => $product->description,
                'price' => $product->price,
                'stock' => 5,
                'images' => ['/images/women-co0610-darling-velvet.jpg'],
                'sizes' => ['S/M', 'L/XL'],
                'colors' => [
                    ['name' => 'Charcoal', 'hex' => '#374151'],
                    ['name' => 'Olive Green', 'hex' => '#556B2F'],
                ],
                'variants' => [
                    [
                        'color' => 'Charcoal',
                        'color_hex' => '#374151',
                        'image_url' => '/images/women-co0610-darling-velvet.jpg',
                        'size' => 'S/M',
                        'stock' => 3,
                        'is_active' => true,
                    ],
                    [
                        'color' => 'Olive Green',
                        'color_hex' => '#556B2F',
                        'image_url' => '/images/women-co0610-olive-green.jpg',
                        'size' => 'L/XL',
                        'stock' => 2,
                        'is_active' => true,
                    ],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('colors.0.image_url', '/images/women-co0610-darling-velvet.jpg')
            ->assertJsonPath('colors.1.image_url', '/images/women-co0610-olive-green.jpg');

        $this->getJson("/api/products/{$product->slug}")
            ->assertOk()
            ->assertJsonPath('product.variants.1.image_url', '/images/women-co0610-olive-green.jpg')
            ->assertJsonPath('product.colors.1.image_url', '/images/women-co0610-olive-green.jpg');
    }
}
