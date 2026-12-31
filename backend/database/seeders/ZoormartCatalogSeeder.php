<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\RestockAlert;
use App\Support\StorefrontCache;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class ZoormartCatalogSeeder extends Seeder
{
    private const PLACEHOLDER_SUBTITLE = 'Avero Winter Collection — Coming Soon';

    /** Photo of each color, by product slug. Leave a color out until it has a photo that really shows it. */
    public const COLOR_IMAGES = [
        'co-0610-darling-velvet-crewneck-top-border-print-wide-leg-loungewear-set' => [
            'Charcoal' => '/images/women-co0610-darling-velvet.jpg',
            'Olive Green' => '/images/women-co0610-olive-green.jpg',
        ],
        'co-0645-are-coming-crewneck-top-plaid-wide-leg-loungewear-set' => [
            'Charcoal' => '/images/women-co0645-charcoal.jpg',
            'Olive Green' => '/images/women-co0645-plaid.jpg',
        ],
        'co-0642-california-varsity-stripe-crewneck-sweatshirt-wide-leg-lounge-set' => [
            'Slate Blue' => '/images/women-co0642-slate-blue.jpg',
            'Burgundy' => '/images/women-co0642-burgundy.jpg',
        ],
        'co-0845-plus-size-floral-velvet-crewneck-top-wide-leg-loungewear-set' => [
            'Mauve Plum' => '/images/women-co0845-floral-velvet.jpg',
            'Burgundy Floral' => '/images/women-co0845-burgundy-floral.jpg',
            'Olive Floral' => '/images/women-co0845-olive-floral.jpg',
        ],
        'ni-0167-ribbed-half-zip-striped-tracksuit-loungewear-co-ord-set' => [
            'Black' => '/images/women-ni0167-black.jpg',
            'Sage Teal' => '/images/women-ni0167-halfzip-striped.jpg',
            'Terracotta' => '/images/women-ni0167-terracotta.jpg',
        ],
        'ta-985-ribbed-bell-sleeve-top-with-wide-leg-loungewear-co-ord-set' => [
            'Sage Green' => '/images/women-ta985-bell-sleeve.jpg',
            'Coral Peach' => '/images/women-ta985-coral-peach.jpg',
            'Black' => '/images/women-ta985-black.jpg',
        ],
        'ro-ribbed-velvet-lace-trim-v-neck-two-piece-winter-loungewear-set' => [
            'Black' => '/images/women-ro-black.jpg',
            'Burgundy' => '/images/women-ro-burgundy.jpg',
            'Pink' => '/images/women-ro-pink.jpg',
            'Navy' => '/images/women-ro-navy.jpg',
            'Olive Green' => '/images/women-ro-olive-green.jpg',
            'Terracotta' => '/images/women-ro-terracotta.jpg',
            'Taupe Beige' => '/images/women-ro-taupe-beige.jpg',
            'Emerald Teal' => '/images/women-ro-emerald-teal.jpg',
            'Charcoal' => '/images/women-ro-charcoal.jpg',
            'Slate Blue' => '/images/women-ro-slate-blue.jpg',
        ],
        'women-cotton-thermal-set-light-lining' => [
            'Burgundy' => '/images/women-thermal-burgundy.jpg',
            'Navy' => '/images/women-thermal-navy.jpg',
            'Purple' => '/images/women-thermal-purple.jpg',
            'Rose' => '/images/women-thermal-rose.jpg',
            'Pink' => '/images/women-thermal-pink.jpg',
            'Cashmere' => '/images/women-thermal-cashmere.jpg',
            'Fuchsia' => '/images/women-thermal-fuchsia.jpg',
            'Turquoise' => '/images/women-thermal-turquoise.jpg',
            'Watermelon' => '/images/women-thermal-watermelon.jpg',
        ],
        'cozy-cream-ribbed-patchwork-loungewear-set' => [
            'Off-White' => '/images/women-cozy-off-white.jpg',
            'Warm Cream' => '/images/women-cozy-warm-cream.jpg',
        ],
        'kids-premium-cotton-thermal-underwear-set-boys' => [
            'Blue' => '/images/kids-thermal-blue.jpg',
            'Black' => '/images/kids-thermal-black.jpg',
            'Brown' => '/images/kids-thermal-brown.jpg',
            'Beige' => '/images/kids-thermal-beige.jpg',
            'Dark Grey' => '/images/kids-thermal-dark-grey.jpg',
            'Bronze' => '/images/kids-thermal-bronze.jpg',
            'Olive Green' => '/images/kids-thermal-olive-green.jpg',
            'Navy' => '/images/kids-thermal-navy.jpg',
        ],
        'kids-premium-cotton-thermal-underwear-set-girls' => [
            'Rose' => '/images/kids-thermal-rose.jpg',
            'Watermelon' => '/images/kids-thermal-watermelon.jpg',
            'Purple' => '/images/kids-thermal-purple.jpg',
            'Turquoise' => '/images/kids-thermal-turquoise.jpg',
            'Sage Green' => '/images/kids-thermal-sage-green.jpg',
        ],
        'kids-premium-cotton-thermal-underwear-set-boys-girls-ages-2-16-years' => [
            'Burgundy' => '/images/kids-thermal-burgundy.jpg',
            'Fuchsia' => '/images/kids-thermal-fuchsia.jpg',
            'Purple' => '/images/kids-thermal-purple.jpg',
            'Rose' => '/images/kids-thermal-rose.jpg',
            'Turquoise' => '/images/kids-thermal-turquoise.jpg',
            'Watermelon' => '/images/kids-thermal-watermelon.jpg',
            'Cashmere' => '/images/kids-thermal-cashmere.jpg',
            'Sage Green' => '/images/kids-thermal-sage-green.jpg',
            'Navy' => '/images/kids-thermal-navy.jpg',
            'Petrol' => '/images/kids-thermal-petrol.jpg',
            'Dark Grey' => '/images/kids-thermal-dark-grey.jpg',
            'Grey' => '/images/kids-thermal-grey.jpg',
            'Olive Green' => '/images/kids-thermal-olive-green.jpg',
            'Beige' => '/images/kids-thermal-beige.jpg',
            'Bronze' => '/images/kids-thermal-bronze.jpg',
            'Brown' => '/images/kids-thermal-brown.jpg',
        ],
        'girls-cherry-print-winter-sweatshirt-pants-set-co-0305' => [
            'Pink' => '/images/kids-co0305-pink.jpg',
            'Fuchsia' => '/images/kids-co0305-fuchsia.jpg',
            'Brown' => '/images/kids-co0305-brown.jpg',
        ],
        'mi-2068-womens-hooded-plush-velvet-wearable-blanket-cape-lounge-poncho' => [
            'Deep Plum' => '/images/women-mi2068-deep-plum.jpg',
            'Olive Green' => '/images/women-mi2068-olive-green.jpg',
            'Slate Blue' => '/images/women-mi2068-slate-blue.jpg',
            'Charcoal' => '/images/women-mi2068-charcoal.jpg',
        ],
        'st-7038-mens-chevron-zip-up-track-jacket-side-stripe-pants-set' => [
            'Olive Green' => '/images/men-st7038-olive-green.jpg',
            'Light Grey' => '/images/men-st7038-light-grey.jpg',
            'Espresso' => '/images/men-st7038-espresso.jpg',
            'Cream Beige' => '/images/men-st7038-cream-beige.jpg',
            'Charcoal Black' => '/images/men-st7038-charcoal-black.jpg',
            'Dark Grey' => '/images/men-st7038-dark-grey.jpg',
        ],
        'co-0808-plus-size-embroidered-velvet-crewneck-top-lace-hem-loungewear-set' => [
            'Mocha Brown' => '/images/women-co0808-mocha-brown.jpg',
            'Olive Taupe' => '/images/women-co0808-olive-taupe.jpg',
        ],
    ];

    /**
     * Imports all 44 product names & prices from zoormart.com mapped into Avero's
     * Men / Women / Kids -> Warmers / Thermal / Pajamas hierarchy, with Arabic titles.
     * Uses freshly generated Avero model placeholder images (never hotlinking zoormart photos).
     * All products & variants start Out of Stock (stock = 0).
     * Safe to re-run: never creates duplicates or overwrites admin edits and stock.
     */
    public function run(): void
    {
        $categories = Category::query()->get()->keyBy('slug');

        $items = self::items();

        $washing = [
            'en' => 'Machine wash cold on gentle cycle. Do not bleach.',
            'ar' => 'غسيل بارد على دورة لطيفة بدون مبيضات.',
        ];
        // Real colors, sizes, per-size prices and descriptions, keyed by product slug
        $details = json_decode(
            (string) file_get_contents(database_path('data/zoormart-details.json')),
            true,
            512,
            JSON_THROW_ON_ERROR
        );

        // Once imported, a missing product was renamed or deleted by the admin, so it is not created again
        $slugs = array_map(fn (array $entry) => Str::slug($entry['name']), $items);
        $alreadyImported = Product::query()->whereIn('slug', $slugs)->exists();

        $kept = DB::transaction(function () use ($items, $categories, $details, $washing, $alreadyImported) {
            $kept = [];
            foreach ($items as $entry) {
                $category = $categories->get($entry['cat']) ?? $categories->first();
                if (! $category) {
                    continue;
                }

                $slug = Str::slug($entry['name']);
                $info = $details[$slug] ?? throw new RuntimeException("Missing details for product '{$slug}'.");

                $product = Product::query()->where('slug', $slug)->first();
                if ($product ? ! $this->isUntouchedPlaceholder($product, $entry, $category->id) : $alreadyImported) {
                    if (! $product || $product->subtitle === self::PLACEHOLDER_SUBTITLE) {
                        $kept[] = $entry['name'];
                    }

                    continue;
                }

                $attributes = [
                    'subtitle' => $info['subtitle'],
                    'subtitle_ar' => $info['subtitle_ar'],
                    'description' => $info['description'],
                    'description_ar' => $info['description_ar'],
                    'fabric_care' => "{$info['fabric']} {$washing['en']}",
                    'fabric_care_ar' => "{$info['fabric_ar']} {$washing['ar']}",
                    'price' => $info['price'],
                ];

                if ($product) {
                    $product->update($attributes);
                    $product->variants()->delete();
                } else {
                    $product = Product::query()->create([
                        ...$attributes,
                        'category_id' => $category->id,
                        'name' => $entry['name'],
                        'name_ar' => $entry['name_ar'],
                        'slug' => $slug,
                        'compare_at_price' => null,
                        'stock' => 0,
                        'images' => [$entry['img']],
                        'colors' => [],
                        'sizes' => [],
                        'is_featured' => $entry['featured'],
                        'is_bestseller' => $entry['bestseller'],
                        'is_active' => true,
                        'rating' => 4.8,
                        'reviews_count' => 0,
                    ]);
                }

                foreach ($info['variants'] as $index => $variant) {
                    ProductVariant::query()->create([
                        'product_id' => $product->id,
                        'color' => $variant['color'],
                        'color_hex' => $variant['color_hex'],
                        'image_url' => self::COLOR_IMAGES[$slug][$variant['color']] ?? null,
                        'size' => $variant['size'],
                        'sku' => sprintf('AV-%s-%02d', $info['code'], $index + 1),
                        'stock' => 0,
                        'price_override' => (float) $variant['price'] === (float) $info['price'] ? null : $variant['price'],
                        'is_active' => true,
                    ]);
                }

                $product->syncStockFromVariants();
            }

            return $kept;
        });

        if ($kept !== []) {
            $this->command?->warn('Left as they are, because they were edited, stocked, ordered, renamed or deleted:');
            foreach ($kept as $name) {
                $this->command?->line("  - {$name}");
            }
        }

        StorefrontCache::flush();
    }

    /** The catalog entries: category, names, price, photo and sizes. */
    public static function items(): array
    {
        return [
            // --- WOMEN: WARMERS ---
            ['cat' => 'women-warmers', 'name' => 'PI-1775 | Beige & Hot Pink Speckled Plush Long Bathrobe – Belted Shawl-Collar Lounge Robe', 'name_ar' => 'PI-1775 | روب طويل قطيفة بيج منقّط بينك بحزام وياقة شال', 'price' => 1679, 'img' => '/images/women-plush-robe.jpg', 'sizes' => ['S/M', 'L/XL'], 'featured' => true, 'bestseller' => true],
            ['cat' => 'women-warmers', 'name' => 'DI-7132 | Red & Black Buffalo Plaid Hooded Wearable Blanket Cape & Lounge Poncho', 'name_ar' => 'DI-7132 | دفاية بونشو / كاب كاروه أحمر في أسود بكابيشو', 'price' => 809, 'img' => '/images/women-plaid-poncho.jpg', 'sizes' => ['One Size'], 'featured' => true, 'bestseller' => true],
            ['cat' => 'women-warmers', 'name' => "MI-2068 | Women's Hooded Plush Velvet Wearable Blanket Cape & Lounge Poncho", 'name_ar' => 'MI-2068 | دفاية كاب قطيفة ناعمة بكابيشو للسيدات', 'price' => 599, 'img' => '/images/women-mi2068-deep-plum.jpg', 'sizes' => ['One Size'], 'featured' => false, 'bestseller' => true],
            ['cat' => 'women-warmers', 'name' => 'PI-1855 | Camel Faux-Fur Zip-Up Knit Cardigan & Paisley Print Loungewear Set', 'name_ar' => 'PI-1855 | طقم كارديجان فرو كاميل بسحاب مع بيجاما مشجرة', 'price' => 1689, 'img' => '/images/women-pi1855-camel-cardigan.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => true, 'bestseller' => false],
            ['cat' => 'women-warmers', 'name' => 'PR-6610 | Dusty Rose Velvet Lace Camisole 3-Piece Loungewear Set with Ribbed Faux-Fur Jacket', 'name_ar' => 'PR-6610 | طقم منزلي 3 قطع قطيفة روز بدانتيل وجاكيت فرو', 'price' => 2297, 'img' => '/images/women-velvet-3pc.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-warmers', 'name' => 'PR-6640 | Festive Red Plush Zip-Up 3-Piece Holiday Loungewear Set', 'name_ar' => 'PR-6640 | طقم شتوي 3 قطع قطيفة أحمر بسحاب', 'price' => 1869, 'img' => '/images/women-pr6640-red-zip-3pc.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-warmers', 'name' => 'Women Plush Hooded Bathrobe | SHT-3160', 'name_ar' => 'SHT-3160 | روب قطيفة حريمي بكابيشو', 'price' => 1249, 'img' => '/images/women-sht3160-hooded-robe.jpg', 'sizes' => ['S/M', 'L/XL'], 'featured' => false, 'bestseller' => false],

            // --- WOMEN: THERMAL ---
            ['cat' => 'women-thermal', 'name' => 'Women Cotton Thermal Set – Light Lining', 'name_ar' => 'طقم ثيرمال حريمي قطن ببطانة خفيفة', 'price' => 749, 'img' => '/images/women-thermal.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => true, 'bestseller' => true],
            ['cat' => 'women-thermal', 'name' => 'RO | Ribbed Velvet Lace-Trim V-Neck Two-Piece Winter Loungewear Set', 'name_ar' => 'RO | طقم شتوي قطعتين قطيفة مضلع بدانتيل وياقة V', 'price' => 1249, 'img' => '/images/women-ro-ribbed-lace.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-thermal', 'name' => 'TA-985 | Ribbed Bell-Sleeve Top with Wide-Leg Loungewear Co-ord Set', 'name_ar' => 'TA-985 | طقم مضلع بأكمام واسعة وبنطلون وايد ليج', 'price' => 949, 'img' => '/images/women-ta985-bell-sleeve.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],

            // --- WOMEN: PAJAMAS ---
            ['cat' => 'women-pajamas', 'name' => 'SM-6329 | Women\'s Red "Happiness Comes With snowflakes" Penguin Velvet Pajama Set', 'name_ar' => 'SM-6329 | بيجاما حريمي قطيفة حمراء بطبعة بطريق وثلوج', 'price' => 1409, 'img' => '/images/women-sm6329-penguin.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => true, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'CO-0610 | "darling" Velvet Crewneck Top & Border-Print Wide-Leg Loungewear Set', 'name_ar' => 'CO-0610 | طقم منزلي قطيفة بنطلون واسع بطبعة darling', 'price' => 1469, 'img' => '/images/women-co0610-darling-velvet.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'CO-0645 | "ARE COMING" Crewneck Top & Plaid Wide-Leg Loungewear Set', 'name_ar' => 'CO-0645 | طقم منزلي توب وبنطلون كاروه واسع', 'price' => 1469, 'img' => '/images/women-co0645-charcoal.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'CO-0642 | California Varsity Stripe Crewneck Sweatshirt & Wide-Leg Lounge Set', 'name_ar' => 'CO-0642 | طقم سويت شيرت كاليفورنيا وبنطلون واسع', 'price' => 1809, 'img' => '/images/women-co0642-slate-blue.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'CO-0808 | Plus-Size Embroidered Velvet Crewneck Top & Lace-Hem Loungewear Set', 'name_ar' => 'CO-0808 | طقم مقاسات خاصة قطيفة مطرزة بدانتيل', 'price' => 1589, 'img' => '/images/women-co0808-mocha-brown.jpg', 'sizes' => ['3XL', '4XL', '5XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'CO-0836 | Plus-Size Slate Blue Velvet Top & Tile Floral Wide-Leg Loungewear Set', 'name_ar' => 'CO-0836 | بيجاما مقاسات خاصة قطيفة أزرق سلات وبنطلون مشجر واسع', 'price' => 1589, 'img' => '/images/women-co0836-slate-floral.jpg', 'sizes' => ['L', 'XL', 'XXL'], 'featured' => true, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'CO-0845 | Plus-Size Floral Velvet Crewneck Top & Wide-Leg Loungewear Set', 'name_ar' => 'CO-0845 | بيجاما مقاسات خاصة قطيفة مشجرة وبنطلون واسع', 'price' => 1589, 'img' => '/images/women-co0845-floral-velvet.jpg', 'sizes' => ['L', 'XL', 'XXL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => "SM-6256 | Women's Red Ribbed Henley Top & Buffalo Plaid Drawstring Pajama Set", 'name_ar' => 'SM-6256 | بيجاما حريمي تيشيرت هينلي أحمر وبنطلون كاروه', 'price' => 1949, 'img' => '/images/women-red-henley-plaid.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => true, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'PI-1400 | Coral & Black Palm Leaf 3-Piece Lace-Trim Camisole, Fluffy Cardigan & Pants Loungewear Set', 'name_ar' => 'PI-1400 | طقم 3 قطع كورال في أسود بكارديجان ناعم ودانتيل', 'price' => 1729, 'img' => '/images/women-pi1400-coral-palm.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'SH-3253 | Unisex Red & Black Buffalo Plaid Wide-Leg Plush Pajama Pants', 'name_ar' => 'SH-3253 | بنطلون بيجاما قطيفة كاروه أحمر في أسود (للجنسين)', 'price' => 449, 'img' => '/images/women-sh3253-plaid-pants.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'MO-3109 | Soft Blue & Cream Striped Button-Up Pajama Set with Embroidered Bunny Patch', 'name_ar' => 'MO-3109 | بيجاما أزرق فاتح وكريمي مخططة بأزرار وتطريز أرنب', 'price' => 1049, 'img' => '/images/women-blue-striped-bunny.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'MO-2845 | Soft White Hello Kitty Print Button-Up Pajama Set with Plush Pocket Patch & Hair Band', 'name_ar' => 'MO-2845 | بيجاما بيضاء طبعة هيلو كيتي بأزرار وتوكة شعر', 'price' => 979, 'img' => '/images/women-mo2845-white-kitty.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'Moon Home Wear MO-3103 – Plush Polka Dot Pajama Set with Pink Collar', 'name_ar' => 'MO-3103 | بيجاما قطيفة منقطة بياقة بينك من مون', 'price' => 979, 'img' => '/images/women-pajamas.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'NI-0167 | Ribbed Half-Zip Striped Tracksuit & Loungewear Co-ord Set', 'name_ar' => 'NI-0167 | طقم منزلي مضلع مخطط بنصف سحاب', 'price' => 1149, 'img' => '/images/women-ni0167-black.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'Blush Pink Ribbed Loungewear Set', 'name_ar' => 'طقم منزلي مضلع لون بينك هادئ', 'price' => 1870, 'img' => '/images/women-blush-ribbed.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'Burgundy Ribbed Polo Collar Loungewear Set', 'name_ar' => 'طقم منزلي مضلع عنابي بياقة بولو', 'price' => 1900, 'img' => '/images/women-burgundy-polo.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'Cozy Cream Ribbed Patchwork Loungewear Set', 'name_ar' => 'طقم منزلي مضلع كريمي بتصميم باتش وورك', 'price' => 1880, 'img' => '/images/women-cream-patchwork.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'Women Soft Fleece Printed Winter Pajama Set | SML-6311', 'name_ar' => 'SML-6311 | بيجاما شتوية فليس ناعمة مشجرة للسيدات', 'price' => 1359, 'img' => '/images/women-sml6311-printed.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => "Women's Pajamas Ke-406", 'name_ar' => 'بيجاما حريمي Ke-406', 'price' => 1270, 'img' => '/images/women-ke406-pajamas.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => "Women's Pajamas Be-7545", 'name_ar' => 'بيجاما حريمي Be-7545', 'price' => 2320, 'img' => '/images/women-be7545-pajamas.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'Women Plush Heart-Print Loungewear Set | SHT-3123', 'name_ar' => 'SHT-3123 | طقم بيجاما قطيفة بطبعة قلوب للسيدات', 'price' => 1589, 'img' => '/images/women-sht3123-heart-print.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'women-pajamas', 'name' => 'Women Plush Hooded Loungewear Set | SHT-3130', 'name_ar' => 'SHT-3130 | طقم منزلي قطيفة بكابيشو للسيدات', 'price' => 1589, 'img' => '/images/women-sht3130-hooded-set.jpg', 'sizes' => ['S', 'M', 'L', 'XL'], 'featured' => false, 'bestseller' => false],

            // --- MEN: WARMERS / PAJAMAS / THERMAL ---
            ['cat' => 'men-warmers', 'name' => "WH-45308 | Unisex Cream & Blue Plush Hooded Dragon Onesie Pajama – Men's & Women's Kigurumi Jumpsuit", 'name_ar' => 'WH-45308 | سالوبيت دفاية تنين قطيفة كريمي في أزرق (للجنسين)', 'price' => 749, 'img' => '/images/men-wh45308-onesie.jpg', 'sizes' => ['S/M', 'L/XL'], 'featured' => true, 'bestseller' => false],
            ['cat' => 'men-warmers', 'name' => 'CO-114 | Men\'s Brown & Cream "Believe Then Become" Color-Block Hoodie & Sweatpants Set', 'name_ar' => 'CO-114 | ترنج رجالي هودي وبنطلون بني في كريمي', 'price' => 2039, 'img' => '/images/men-warmers.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => true, 'bestseller' => false],
            ['cat' => 'men-pajamas', 'name' => "ST-7038 | Men's Chevron Zip-Up Track Jacket & Side-Stripe Pants Set", 'name_ar' => 'ST-7038 | ترنج رجالي جاكيت بسحاب وتصميم شيفرون', 'price' => 2039, 'img' => '/images/men-st7038-olive-green.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => true, 'bestseller' => false],
            ['cat' => 'men-pajamas', 'name' => 'CO-124 | Men\'s Burgundy & Navy "Staying" Two-Tone Hoodie & Sweatpants Tracksuit Set', 'name_ar' => 'CO-124 | ترنج رجالي هودي عنابي في كحلي', 'price' => 2039, 'img' => '/images/men-twotone-tracksuit.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'men-pajamas', 'name' => 'CO-128 | Men\'s Navy Blue White-Piped "PAIN" Patch Hoodie & Wide-Leg Tracksuit Set', 'name_ar' => 'CO-128 | ترنج رجالي كحلي ببايبينج أبيض وبنطلون واسع', 'price' => 2039, 'img' => '/images/men-co128-navy-piped.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'men-pajamas', 'name' => 'CO-120 | Men\'s Black "93 IN.ARES" Contrast-Piping Hoodie & Wide-Leg Tracksuit Set', 'name_ar' => 'CO-120 | ترنج رجالي أسود ببايبينج أبيض وبنطلون واسع', 'price' => 2039, 'img' => '/images/men-black-tracksuit.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'men-thermal', 'name' => "CO-104 | Men's Black Triple-Stripe Hoodie & Jogger Tracksuit Set", 'name_ar' => 'CO-104 | ترنج رجالي أسود بثلاث خطوط وهودي', 'price' => 2039, 'img' => '/images/men-thermal.jpg', 'sizes' => ['M', 'L', 'XL', 'XXL'], 'featured' => true, 'bestseller' => false],

            // --- KIDS: THERMAL ---
            ['cat' => 'kids-thermal', 'name' => 'Kids Premium Cotton Thermal Underwear Set | Boys', 'name_ar' => 'طقم ثيرمال قطني فاخر للأولاد', 'price' => 475, 'img' => '/images/kids-thermal-boys.jpg', 'sizes' => ['4-6 Yrs', '6-8 Yrs', '8-10 Yrs', '10-12 Yrs'], 'featured' => true, 'bestseller' => false],
            ['cat' => 'kids-thermal', 'name' => 'Kids Premium Cotton Thermal Underwear Set | Girls', 'name_ar' => 'طقم ثيرمال قطني فاخر للبنات', 'price' => 475, 'img' => '/images/kids-thermal-girls.jpg', 'sizes' => ['4-6 Yrs', '6-8 Yrs', '8-10 Yrs', '10-12 Yrs'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'kids-thermal', 'name' => 'Kids Premium Cotton Thermal Underwear Set – Boys & Girls | Ages 2–16 Years', 'name_ar' => 'طقم ثيرمال قطني فاخر للأطفال (أولاد وبنات) سن 2 إلى 16 سنة', 'price' => 485, 'img' => '/images/kids-thermal.jpg', 'sizes' => ['2-4 Yrs', '4-7 Yrs', '8-12 Yrs', '12-16 Yrs'], 'featured' => false, 'bestseller' => false],

            // --- KIDS: PAJAMAS & WARMERS ---
            ['cat' => 'kids-warmers', 'name' => 'Girls Cherry Print Winter Sweatshirt & Pants Set | CO-0305', 'name_ar' => 'CO-0305 | طقم شتوي بناتي سويت شيرت وبنطلون بطبعة كرز', 'price' => 1269, 'img' => '/images/kids-cherry-pajama.jpg', 'sizes' => ['4-6 Yrs', '6-8 Yrs', '8-10 Yrs', '10-12 Yrs'], 'featured' => true, 'bestseller' => false],
            ['cat' => 'kids-pajamas', 'name' => 'Youth Pajama Set with Striped Pants', 'name_ar' => 'بيجاما شبابي / أطفال ببنطلون مخطط', 'price' => 1110, 'img' => '/images/kids-pajama-striped.jpg', 'sizes' => ['6-8 Yrs', '8-10 Yrs', '10-12 Yrs'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'kids-pajamas', 'name' => 'Youth Pajama Set with Cherry Striped Pants', 'name_ar' => 'بيجاما شبابي / أطفال ببنطلون مخطط وطبعة كرز', 'price' => 1230, 'img' => '/images/kids-youth-cherry.jpg', 'sizes' => ['6-8 Yrs', '8-10 Yrs', '10-12 Yrs'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'kids-pajamas', 'name' => 'Plush Kids Pajama Set with Plaid Pants', 'name_ar' => 'بيجاما أطفال قطيفة ببنطلون كاروه', 'price' => 910, 'img' => '/images/kids-pajama-plaid.jpg', 'sizes' => ['4-6 Yrs', '6-8 Yrs', '8-10 Yrs'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'kids-pajamas', 'name' => 'Kids Pajama Set with Striped Pants', 'name_ar' => 'بيجاما أطفال شتوية ببنطلون مخطط', 'price' => 999, 'img' => '/images/kids-pajamas.jpg', 'sizes' => ['4-6 Yrs', '6-8 Yrs', '8-10 Yrs'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'kids-pajamas', 'name' => 'Elegant & Cozy Winter Style Kids Pajama Set', 'name_ar' => 'بيجاما أطفال شتوية أنيقة ومريحة', 'price' => 1060, 'img' => '/images/kids-pajama-velvet.jpg', 'sizes' => ['4-6 Yrs', '6-8 Yrs', '8-10 Yrs'], 'featured' => false, 'bestseller' => false],
            ['cat' => 'kids-pajamas', 'name' => 'Girls Cozy Hot Cocoa Printed Winter Pajama Set | SML 1243-2243', 'name_ar' => 'SML 1243-2243 | بيجاما بناتي شتوية بطبعة هوت كاكاو', 'price' => 909, 'img' => '/images/kids-pajama-cocoa.jpg', 'sizes' => ['4-6 Yrs', '6-8 Yrs', '8-10 Yrs', '10-12 Yrs'], 'featured' => false, 'bestseller' => false],
        ];
    }

    /**
     * True only for products still exactly as the first import left them. Anything the admin
     * edited or stocked, or a customer ordered or asked about, is never overwritten.
     */
    private function isUntouchedPlaceholder(Product $product, array $entry, int $categoryId): bool
    {
        $original = [
            'category_id' => $categoryId,
            'name' => $entry['name'],
            'name_ar' => $entry['name_ar'],
            'subtitle' => self::PLACEHOLDER_SUBTITLE,
            'subtitle_ar' => 'تشكيلة شتاء Avero — متوفرة قريباً',
            'description' => "{$entry['name']} — crafted for warm indoor comfort during winter. Currently out of stock and restocking soon at Avero.",
            'description_ar' => "{$entry['name_ar']} — خامة شتوية دافئة ومريحة. غير متوفر حالياً وسيتم توفيره قريباً في Avero.",
            'fabric_care' => 'Machine wash cold on gentle cycle. Do not bleach.',
            'fabric_care_ar' => 'غسيل بارد على دورة لطيفة بدون مبيضات.',
            'price' => (float) $entry['price'],
            'compare_at_price' => null,
            'stock' => 0,
            'images' => [$entry['img']],
            'sizes' => $entry['sizes'],
            'is_featured' => $entry['featured'],
            'is_bestseller' => $entry['bestseller'],
            'is_active' => true,
        ];
        foreach ($original as $field => $value) {
            if ($product->{$field} !== $value) {
                return false;
            }
        }

        $variants = $product->variants()->orderBy('id')->get();

        return $variants->pluck('size')->all() === $entry['sizes']
            && $variants->every(fn (ProductVariant $variant) => $variant->color === 'Default'
                && $variant->color_hex === '#C45D3E'
                && $variant->stock === 0
                && $variant->price_override === null
                && $variant->is_active
                && str_starts_with($variant->sku, 'AV-ZM-'))
            && ! $product->orderItems()->exists()
            && ! RestockAlert::query()->where('product_id', $product->id)->exists();
    }
}
