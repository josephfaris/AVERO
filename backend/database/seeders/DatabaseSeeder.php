<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Coupon;
use App\Models\CustomerAddress;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\Setting;
use App\Models\User;
use App\Support\StorefrontCache;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $adminEmail = strtolower(trim((string) config('app.seed.admin_email', 'admin@avero-eg.com')));

        User::query()->updateOrCreate(
            ['email' => $adminEmail],
            [
                'name' => 'Avero Admin',
                'phone' => '01000000000',
                'password' => Hash::make($this->seedPassword('app.seed.admin_password', 'SEED_ADMIN_PASSWORD', $adminEmail)),
                'is_admin' => true,
            ]
        );

        // Demo customer, orders and reviews are for development only, never for a live store
        $withDemoData = app()->environment('local', 'testing');

        $settings = [
            'store_name' => 'Avero',
            'admin_order_email' => $adminEmail,
            'free_shipping_threshold' => '2000',
            'shipping_fee' => '60',
            'announcement_text' => 'Free Shipping across Egypt on orders over 2,000 EGP • Cash on Delivery Available',
            'announcement_text_ar' => 'شحن مجاني لجميع محافظات مصر للطلبات فوق 2,000 ج.م • متاح الدفع عند الاستلام',
            'whatsapp_number' => (string) config('app.seed.whatsapp_number') ?: ($withDemoData ? '+201000000000' : ''),
            'whatsapp_auto_confirm' => '0',
            'whatsapp_notify_admin' => '1',
            'whatsapp_message_lang' => 'both',
            'currency' => 'EGP',
        ];

        foreach ($settings as $key => $value) {
            Setting::setValue($key, $value);
        }

        // Promo Codes
        $warmCoupon = Coupon::query()->create([
            'code' => 'WARM15',
            'description' => '15% off winter warmers on orders over 1,000 EGP (max 400 EGP)',
            'type' => 'percentage',
            'value' => 15,
            'min_order_amount' => 1000,
            'max_discount_amount' => 400,
            'usage_limit' => 500,
            'used_count' => $withDemoData ? 1 : 0,
            'is_active' => true,
        ]);

        Coupon::query()->create([
            'code' => 'COZY100',
            'description' => '100 EGP instant discount on orders of 800 EGP or more',
            'type' => 'fixed',
            'value' => 100,
            'min_order_amount' => 800,
            'max_discount_amount' => null,
            'usage_limit' => 250,
            'used_count' => 0,
            'is_active' => true,
        ]);

        $mainCategoriesData = [
            [
                'name' => 'Men',
                'name_ar' => 'رجالي',
                'slug' => 'men',
                'description' => 'Warmers, thermal sets, and winter pajamas designed for men.',
                'description_ar' => 'دفايات وأطقم حرارية (ثيرمال) وبيجامات شتوية للرجال.',
                'image' => '/images/men-warmers.jpg',
                'sort_order' => 1,
                'children' => [
                    [
                        'name' => 'Warmers',
                        'name_ar' => 'دفايات',
                        'slug' => 'men-warmers',
                        'description' => 'Oversized sherpa & fleece wearable warmers for men.',
                        'description_ar' => 'دفايات وهوديز شيربا وفليس مريحة للرجال.',
                        'image' => '/images/men-warmers.jpg',
                        'sort_order' => 1,
                    ],
                    [
                        'name' => 'Thermal',
                        'name_ar' => 'ثيرمال',
                        'slug' => 'men-thermal',
                        'description' => 'Breathable cotton-fleece thermal base layers for men.',
                        'description_ar' => 'أطقم حرارية (ثيرمال) مبطنة وعالية التهوية للرجال.',
                        'image' => '/images/men-thermal.jpg',
                        'sort_order' => 2,
                    ],
                    [
                        'name' => 'Pajamas',
                        'name_ar' => 'بيجامات',
                        'slug' => 'men-pajamas',
                        'description' => 'Plush polar fleece loungewear and winter pajama sets for men.',
                        'description_ar' => 'بيجامات وأطقم منزلية فليس دافئة للرجال.',
                        'image' => '/images/men-pajamas.jpg',
                        'sort_order' => 3,
                    ],
                ],
            ],
            [
                'name' => 'Women',
                'name_ar' => 'حريمي',
                'slug' => 'women',
                'description' => 'Cozy warmers, thermal layers, and plush pajamas for women.',
                'description_ar' => 'دفايات وثيرمال وبيجامات شتوية ناعمة للسيدات.',
                'image' => '/images/women-warmers.jpg',
                'sort_order' => 2,
                'children' => [
                    [
                        'name' => 'Warmers',
                        'name_ar' => 'دفايات',
                        'slug' => 'women-warmers',
                        'description' => 'Oversized sherpa hoodies and wearable blanket wraps for women.',
                        'description_ar' => 'دفايات وهوديز بطانية مبطنة شيربا للسيدات.',
                        'image' => '/images/women-warmers.jpg',
                        'sort_order' => 1,
                    ],
                    [
                        'name' => 'Thermal',
                        'name_ar' => 'ثيرمال',
                        'slug' => 'women-thermal',
                        'description' => 'Seamless & ribbed thermal innerwear sets for women.',
                        'description_ar' => 'أطقم حرارية (ثيرمال) ناعمة ومريحة للسيدات.',
                        'image' => '/images/women-thermal.jpg',
                        'sort_order' => 2,
                    ],
                    [
                        'name' => 'Pajamas',
                        'name_ar' => 'بيجامات',
                        'slug' => 'women-pajamas',
                        'description' => 'Soft fleece sleepwear sets and cozy winter robes for women.',
                        'description_ar' => 'بيجامات فليس وأرواب شتوية فاخرة للسيدات.',
                        'image' => '/images/women-pajamas.jpg',
                        'sort_order' => 3,
                    ],
                ],
            ],
            [
                'name' => 'Kids',
                'name_ar' => 'أطفال',
                'slug' => 'kids',
                'description' => 'Skin-safe warmers, thermal sets, and cozy pajamas for kids.',
                'description_ar' => 'دفايات وثيرمال وبيجامات دافئة وآمنة للأطفال.',
                'image' => '/images/kids-warmers.jpg',
                'sort_order' => 3,
                'children' => [
                    [
                        'name' => 'Warmers',
                        'name_ar' => 'دفايات',
                        'slug' => 'kids-warmers',
                        'description' => 'Cloud-soft sherpa wearable blanket hoodies for kids.',
                        'description_ar' => 'دفايات وهوديز شيربا ناعمة للأطفال.',
                        'image' => '/images/kids-warmers.jpg',
                        'sort_order' => 1,
                    ],
                    [
                        'name' => 'Thermal',
                        'name_ar' => 'ثيرمال',
                        'slug' => 'kids-thermal',
                        'description' => 'Gentle organic cotton thermal sets for school & home.',
                        'description_ar' => 'أطقم حرارية (ثيرمال) قطنية آمنة لبشرة الأطفال.',
                        'image' => '/images/kids-thermal.jpg',
                        'sort_order' => 2,
                    ],
                    [
                        'name' => 'Pajamas',
                        'name_ar' => 'بيجامات',
                        'slug' => 'kids-pajamas',
                        'description' => 'Warm plush fleece winter pajama sets for kids.',
                        'description_ar' => 'بيجامات فليس شتوية دافئة ومريحة للأطفال.',
                        'image' => '/images/kids-pajamas.jpg',
                        'sort_order' => 3,
                    ],
                ],
            ],
        ];

        foreach ($mainCategoriesData as $mainData) {
            $childrenData = $mainData['children'];
            unset($mainData['children']);
            $parent = Category::query()->create($mainData);

            foreach ($childrenData as $childData) {
                $childData['parent_id'] = $parent->id;
                Category::query()->create($childData);
            }
        }

        // Import all 44 product names & prices from zoormart.com (fresh Avero model images, all Out of Stock)
        $this->call(ZoormartCatalogSeeder::class);

        if ($withDemoData) {
            $this->seedDemoData($warmCoupon);
        }

        $this->call(ShippingZoneSeeder::class);

        StorefrontCache::flush();
    }

    private function seedDemoData(Coupon $warmCoupon): void
    {
        $customer = User::query()->updateOrCreate(
            ['email' => 'customer@avero-eg.com'],
            [
                'name' => 'Mariam Tarek',
                'phone' => '01012345678',
                'password' => Hash::make($this->seedPassword('app.seed.customer_password', 'SEED_CUSTOMER_PASSWORD', 'customer@avero-eg.com')),
                'is_admin' => false,
            ]
        );

        CustomerAddress::query()->create([
            'user_id' => $customer->id,
            'label' => 'Home',
            'recipient_name' => 'Mariam Tarek',
            'phone' => '01012345678',
            'governorate' => 'Cairo',
            'address' => '14 El-Thawra St, Heliopolis, Apt 6',
            'is_default' => true,
        ]);

        CustomerAddress::query()->create([
            'user_id' => $customer->id,
            'label' => 'Alexandria Retreat',
            'recipient_name' => 'Mariam Tarek',
            'phone' => '01012345678',
            'governorate' => 'Alexandria',
            'address' => '45 Abu Qir St, Roushdy, Floor 4',
            'is_default' => false,
        ]);

        $createdProducts = Product::query()->with('variants')->orderBy('id')->get();
        if ($createdProducts->count() >= 4) {
            $sampleOrders = [
                [
                    'order_number' => 'AV-20261210-1001',
                    'user_id' => $customer->id,
                    'customer_name' => 'Mariam Tarek',
                    'customer_phone' => '01012345678',
                    'customer_email' => 'customer@avero-eg.com',
                    'governorate' => 'Cairo',
                    'address' => '14 El-Thawra St, Heliopolis, Apt 6',
                    'notes' => 'Please call before delivery.',
                    'coupon' => $warmCoupon,
                    'status' => 'delivered',
                    'items' => [
                        ['product' => $createdProducts[0], 'qty' => 1],
                        ['product' => $createdProducts[1], 'qty' => 1],
                    ],
                ],
                [
                    'order_number' => 'AV-20261209-1002',
                    'user_id' => null,
                    'customer_name' => 'Karim Abdelrahman',
                    'customer_phone' => '01198765432',
                    'customer_email' => null,
                    'governorate' => 'Giza',
                    'address' => '28 Mohi El-Din Abu El-Ezz, Dokki',
                    'notes' => null,
                    'coupon' => null,
                    'status' => 'confirmed',
                    'items' => [
                        ['product' => $createdProducts[24] ?? $createdProducts[2], 'qty' => 1],
                    ],
                ],
                [
                    'order_number' => 'AV-20261207-1003',
                    'user_id' => null,
                    'customer_name' => 'Salma Hassan',
                    'customer_phone' => '01234567890',
                    'customer_email' => 'salma.h@example.com',
                    'governorate' => 'Alexandria',
                    'address' => '102 Corniche Road, Stanley',
                    'notes' => 'Gift wrap if possible.',
                    'coupon' => null,
                    'status' => 'pending',
                    'items' => [
                        ['product' => $createdProducts[31] ?? $createdProducts[3], 'qty' => 2],
                    ],
                ],
            ];

            foreach ($sampleOrders as $sample) {
                $subtotal = 0;
                $itemsPayload = [];
                foreach ($sample['items'] as $entry) {
                    /** @var Product $p */
                    $p = $entry['product'];
                    $variant = $p->variants->first();
                    $lineTotal = $p->price * $entry['qty'];
                    $subtotal += $lineTotal;
                    $itemsPayload[] = [
                        'product_id' => $p->id,
                        'product_variant_id' => $variant?->id,
                        'product_name' => $p->name,
                        'product_image' => $p->images[0] ?? null,
                        'color' => $variant?->color ?? 'Default',
                        'size' => $variant?->size ?? 'One Size',
                        'sku' => $variant?->sku,
                        'unit_price' => $p->price,
                        'quantity' => $entry['qty'],
                        'line_total' => $lineTotal,
                    ];
                }

                /** @var Coupon|null $coupon */
                $coupon = $sample['coupon'];
                $discountAmount = $coupon ? $coupon->calculateDiscount($subtotal) : 0;
                $discountedSubtotal = max(0, $subtotal - $discountAmount);
                $shippingFee = $discountedSubtotal >= 2000 ? 0 : 60;

                $order = Order::query()->create([
                    'order_number' => $sample['order_number'],
                    'user_id' => $sample['user_id'],
                    'customer_name' => $sample['customer_name'],
                    'customer_phone' => $sample['customer_phone'],
                    'customer_email' => $sample['customer_email'],
                    'governorate' => $sample['governorate'],
                    'address' => $sample['address'],
                    'notes' => $sample['notes'],
                    'payment_method' => 'cod',
                    'coupon_id' => $coupon?->id,
                    'coupon_code' => $coupon?->code,
                    'status' => $sample['status'],
                    'subtotal' => $subtotal,
                    'discount_amount' => $discountAmount,
                    'shipping_fee' => $shippingFee,
                    'total' => $discountedSubtotal + $shippingFee,
                ]);

                $order->items()->createMany($itemsPayload);
            }

            $reviewsSeed = [
                [
                    'product' => $createdProducts[0],
                    'user_id' => $customer->id,
                    'author_name' => 'Mariam Tarek',
                    'author_city' => 'Cairo',
                    'rating' => 5,
                    'title' => 'So soft & super warm!',
                    'comment' => 'Loved the plush fabric and cozy fit during cold winter nights.',
                    'is_verified_purchase' => true,
                ],
                [
                    'product' => $createdProducts[1],
                    'user_id' => null,
                    'author_name' => 'Nourhan Adel',
                    'author_city' => 'Giza',
                    'rating' => 5,
                    'title' => 'Perfect winter cape',
                    'comment' => 'Warm, lightweight, and looks great at home.',
                    'is_verified_purchase' => false,
                ],
                [
                    'product' => $createdProducts[6] ?? $createdProducts[2],
                    'user_id' => null,
                    'author_name' => 'Salma El-Sherif',
                    'author_city' => 'Alexandria',
                    'rating' => 5,
                    'title' => 'Best thermal set',
                    'comment' => 'Keeps me warm all day without feeling bulky.',
                    'is_verified_purchase' => false,
                ],
                [
                    'product' => $createdProducts[31] ?? $createdProducts[3],
                    'user_id' => null,
                    'author_name' => 'Hana Mostafa',
                    'author_city' => 'Cairo',
                    'rating' => 5,
                    'title' => 'Great quality for kids',
                    'comment' => 'Soft on sensitive skin and washes nicely.',
                    'is_verified_purchase' => false,
                ],
            ];

            $touchedProducts = [];
            foreach ($reviewsSeed as $rev) {
                /** @var Product $p */
                $p = $rev['product'];
                Review::query()->create([
                    'product_id' => $p->id,
                    'user_id' => $rev['user_id'],
                    'author_name' => $rev['author_name'],
                    'author_city' => $rev['author_city'],
                    'rating' => $rev['rating'],
                    'title' => $rev['title'],
                    'comment' => $rev['comment'],
                    'is_verified_purchase' => $rev['is_verified_purchase'],
                    'is_approved' => true,
                ]);
                $touchedProducts[$p->id] = $p;
            }

            foreach ($touchedProducts as $p) {
                $p->recalculateRatingStats();
            }
        }
    }

    private function seedPassword(string $configKey, string $envHint, string $email): string
    {
        $fromConfig = (string) config($configKey, '');
        if ($fromConfig !== '') {
            return $fromConfig;
        }

        if (app()->environment('local', 'testing')) {
            return 'password123';
        }

        $generated = Str::password(16);
        $this->command?->warn("Generated password for {$email}: {$generated} (set {$envHint} in .env to choose your own)");

        return $generated;
    }
}
