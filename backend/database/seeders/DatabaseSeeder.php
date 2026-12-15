<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Coupon;
use App\Models\CustomerAddress;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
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
        $adminEmail = strtolower(trim((string) config('app.seed.admin_email', 'admin@avero.com')));

        User::query()->updateOrCreate(
            ['email' => $adminEmail],
            [
                'name' => 'Avero Admin',
                'phone' => '01000000000',
                'password' => Hash::make($this->seedPassword('app.seed.admin_password', 'SEED_ADMIN_PASSWORD', $adminEmail)),
                'is_admin' => true,
            ]
        );

        $customer = User::query()->updateOrCreate(
            ['email' => 'customer@avero.com'],
            [
                'name' => 'Mariam Tarek',
                'phone' => '01012345678',
                'password' => Hash::make($this->seedPassword('app.seed.customer_password', 'SEED_CUSTOMER_PASSWORD', 'customer@avero.com')),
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

        $settings = [
            'store_name' => 'Avero',
            'admin_order_email' => $adminEmail,
            'free_shipping_threshold' => '2000',
            'shipping_fee' => '85',
            'announcement_text' => 'Free Shipping across Egypt on orders over 2,000 EGP • Use WARM15 for 15% off',
            'announcement_text_ar' => 'شحن مجاني لجميع محافظات مصر للطلبات فوق 2,000 ج.م • استخدم كود WARM15 لخصم 15%',
            'whatsapp_number' => '+201000000000',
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
            'used_count' => 1,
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

        $categoriesData = [
            [
                'name' => 'Wearable Blankets',
                'name_ar' => 'بطانيات قابلة للارتداء',
                'slug' => 'wearable-blankets',
                'description' => 'Oversized sherpa & fleece hoodies built for effortless warmth indoors.',
                'description_ar' => 'هوديز بطانية واسعة مبطنة بشيربا وفليس ناعم لدفء مثالي في البيت.',
                'image' => '/images/wearable-blanket.jpg',
                'sort_order' => 1,
            ],
            [
                'name' => 'Thermal Sets',
                'name_ar' => 'أطقم حرارية (ثيرمال)',
                'slug' => 'thermal-sets',
                'description' => 'Breathable ribbed cotton-fleece base layers that lock in body heat.',
                'description_ar' => 'أطقم قطنية حرارية مبطنة تحافظ على حرارة الجسم وتمنحك تنفساً مريحاً.',
                'image' => '/images/thermal-set.jpg',
                'sort_order' => 2,
            ],
            [
                'name' => 'Plush Homewear',
                'name_ar' => 'ملابس بيت قطيفة',
                'slug' => 'plush-homewear',
                'description' => 'Soft fleece loungewear sets and winter robes made for slow mornings.',
                'description_ar' => 'بيجامات وأرواب فليس فاخرة لأجواء الشتاء الدافئة في المنزل.',
                'image' => '/images/plush-homewear.jpg',
                'sort_order' => 3,
            ],
            [
                'name' => 'Kids Warmers',
                'name_ar' => 'دفايات الأطفال',
                'slug' => 'kids-warmers',
                'description' => 'Cloud-soft wearable blankets and thermal sets for kids ages 3–14.',
                'description_ar' => 'هوديز بطانية وأطقم حرارية ناعمة وآمنة لبشرة الأطفال من سن 3 إلى 14 سنة.',
                'image' => '/images/kids-warmer.jpg',
                'sort_order' => 4,
            ],
        ];

        $categories = [];
        foreach ($categoriesData as $cat) {
            $categories[$cat['slug']] = Category::query()->create($cat);
        }

        $productsData = [
            [
                'category_slug' => 'wearable-blankets',
                'name' => 'CloudHug Oversized Sherpa Hoodie',
                'name_ar' => 'هودي بطانية كلاود هج أوفرسايز شيربا',
                'slug' => 'cloudhug-oversized-sherpa-hoodie',
                'subtitle' => 'Double-layered flannel fleece & cloud sherpa lining',
                'subtitle_ar' => 'طبقتان من الفلانيل فليس الناعم وبطانة شيربا سحابية دافئة',
                'description' => 'Wrap yourself in instant winter comfort with our signature CloudHug Wearable Blanket Hoodie. Designed with ultra-soft flannel fleece outside, plush sherpa wool inside, deep kangaroo pockets for your hands or phone, and elastic ribbed cuffs so sleeves stay out of the way.',
                'description_ar' => 'استمتع بدفء الشتاء الفوري مع هودي البطانية الشهير CloudHug. مصمم بفليس فلانيل فائق النعومة من الخارج وبطانة شيربا كثيفة من الداخل، مع جيب كنغر عميق لليدين أو الهاتف وأساور مطاطية عملية.',
                'fabric_care' => '100% Microfiber Flannel & Sherpa Fleece (420 GSM). Machine wash cold on gentle cycle, tumble dry low. Do not iron or bleach.',
                'fabric_care_ar' => 'مايكروفايبر فلانيل وشيربا 100% بكثافة 420 جرام. غسيل بارد في الغسالة على دورة لطيفة بدون مبيضات أو كي.',
                'price' => 1290,
                'compare_at_price' => 1590,
                'stock' => 34,
                'images' => ['/images/wearable-blanket.jpg', '/images/hero-banner.jpg'],
                'colors' => [
                    ['name' => 'Terracotta', 'hex' => '#C45D3E'],
                    ['name' => 'Oatmeal Cream', 'hex' => '#E5DDD0'],
                    ['name' => 'Espresso', 'hex' => '#3B2C24'],
                    ['name' => 'Sage', 'hex' => '#4A6B5D'],
                ],
                'sizes' => ['One Size'],
                'is_featured' => true,
                'is_bestseller' => true,
                'rating' => 4.9,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'wearable-blankets',
                'name' => 'SnuggleZip Full-Zip Blanket Robe',
                'name_ar' => 'روب بطانية سناجل زيب بسحاب كامل',
                'slug' => 'snugglezip-full-zip-blanket-robe',
                'subtitle' => 'Easy front zipper with extra-long knee coverage',
                'subtitle_ar' => 'سحاب أمامي سهل الاستخدام وطول يغطي الركبة لدفء إضافي',
                'description' => 'Everything you love about a wearable blanket, upgraded with a smooth full-length two-way zipper. Slip it on over pajamas in seconds for chilly mornings, WFH sessions, or balcony coffee.',
                'description_ar' => 'كل ما تحبه في البطانية القابلة للارتداء مع سحاب أمامي مزدوج سلس. ارتديه فوق البيجاما في ثوانٍ لصباح الشتاء البارد أو العمل من المنزل.',
                'fabric_care' => '400 GSM brushed coral fleece with lamb-fleece interior. Machine washable at 30°C.',
                'fabric_care_ar' => 'كورال فليس كثافة 400 جرام مع بطانة ناعمة. يُغسل في الغسالة على حرارة 30 مئوية.',
                'price' => 1450,
                'compare_at_price' => 1750,
                'stock' => 22,
                'images' => ['/images/hero-banner.jpg', '/images/wearable-blanket.jpg'],
                'colors' => [
                    ['name' => 'Espresso', 'hex' => '#3B2C24'],
                    ['name' => 'Terracotta', 'hex' => '#C45D3E'],
                    ['name' => 'Charcoal', 'hex' => '#2E2E30'],
                ],
                'sizes' => ['S/M', 'L/XL'],
                'is_featured' => true,
                'is_bestseller' => false,
                'rating' => 4.8,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'wearable-blankets',
                'name' => 'Nordic Reversible Sherpa Poncho',
                'name_ar' => 'بونشو شيربا نورديك بوجهين',
                'slug' => 'nordic-reversible-sherpa-poncho',
                'subtitle' => 'Two-in-one reversible wrap with cozy hood',
                'subtitle_ar' => 'تصميم عملي بوجهين مع غطاء رأس دافئ',
                'description' => 'Wear it velvet-fleece side out or fluffy sherpa side out. Relaxed drape gives unrestricted arm movement while keeping your shoulders and torso toasty warm.',
                'description_ar' => 'يمكن ارتداؤه على وجه الفليس المخملي أو وجه الشيربا المنفوش. يمنحك حرية حركة كاملة للذراعين مع الحفاظ على دفء الكتفين والجسم.',
                'fabric_care' => 'Reversible polyester micro-mink & sherpa. Cold wash, hang dry.',
                'fabric_care_ar' => 'مايكرو مينك وشيربا بوجهين. غسيل بماء بارد ويُترك ليجف طبيعياً.',
                'price' => 1150,
                'compare_at_price' => 1390,
                'stock' => 18,
                'images' => ['/images/wearable-blanket.jpg'],
                'colors' => [
                    ['name' => 'Dusty Rose', 'hex' => '#C48A84'],
                    ['name' => 'Oatmeal Cream', 'hex' => '#E5DDD0'],
                ],
                'sizes' => ['One Size'],
                'is_featured' => false,
                'is_bestseller' => true,
                'rating' => 4.9,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'thermal-sets',
                'name' => 'Ribbed Cotton-Fleece Thermal Set',
                'name_ar' => 'طقم حراري قطن مضلع مبطن فليس',
                'slug' => 'ribbed-cotton-fleece-thermal-set',
                'subtitle' => '2-piece breathable heat-retaining base layer',
                'subtitle_ar' => 'طقم قطعتين عالي التهوية لحفظ حرارة الجسم طوال اليوم',
                'description' => 'Engineered to keep you warm without bulk. Our silky-soft ribbed cotton blend features a brushed micro-fleece interior that traps natural warmth while remaining breathable under everyday outfits or at home.',
                'description_ar' => 'مصمم ليمنحك الدفء بدون أي ثقل. نسيج قطني مضلع ناعم ببطانة مايكرو فليس تحفظ الدفء الطبيعي مع تهوية مريحة تحت الملابس اليومية أو في المنزل.',
                'fabric_care' => '65% Combed Cotton, 30% Thermal Microfiber, 5% Elastane. Machine wash cold, dry flat.',
                'fabric_care_ar' => '65% قطن ممشط، 30% مايكروفايبر حراري، 5% إيلاستين. غسيل بارد وتجفيف مسطح.',
                'price' => 790,
                'compare_at_price' => 950,
                'stock' => 45,
                'images' => ['/images/thermal-set.jpg'],
                'colors' => [
                    ['name' => 'Oatmeal Cream', 'hex' => '#E5DDD0'],
                    ['name' => 'Charcoal', 'hex' => '#2E2E30'],
                    ['name' => 'Espresso', 'hex' => '#3B2C24'],
                ],
                'sizes' => ['S', 'M', 'L', 'XL', 'XXL'],
                'is_featured' => true,
                'is_bestseller' => true,
                'rating' => 4.9,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'thermal-sets',
                'name' => 'FeatherHeat High-Neck Thermal Top & Legging',
                'name_ar' => 'طقم حراري فيذر هيت برقبة عالية',
                'slug' => 'featherheat-high-neck-thermal-set',
                'subtitle' => 'Mock-neck silhouette for crisp winter days',
                'subtitle_ar' => 'تصميم أنيق برقبة عالية لأيام الشتاء شديدة البرودة',
                'description' => 'A sleek mock-neck thermal warmer set tailored for both indoor lounging and layering under coats. Four-way stretch moves comfortably with your body all day.',
                'description_ar' => 'طقم حراري برقبة عالية يناسب اللبس المنزلي أو التدفئة تحت المعاطف. مرونة رباعية الاتجاهات تتحرك معك براحة طوال اليوم.',
                'fabric_care' => 'Brushed modal-cotton thermal knit. Gentle machine wash 30°C.',
                'fabric_care_ar' => 'تريكو حراري من المودال والقطن. غسيل لطيف على 30 درجة مئوية.',
                'price' => 840,
                'compare_at_price' => 990,
                'stock' => 28,
                'images' => ['/images/thermal-set.jpg'],
                'colors' => [
                    ['name' => 'Charcoal', 'hex' => '#2E2E30'],
                    ['name' => 'Oatmeal Cream', 'hex' => '#E5DDD0'],
                    ['name' => 'Sage', 'hex' => '#4A6B5D'],
                ],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'is_featured' => false,
                'is_bestseller' => false,
                'rating' => 4.7,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'thermal-sets',
                'name' => 'VelvetTouch Seamless Thermal Warmer Set',
                'name_ar' => 'طقم حراري فيلفيت تاتش بدون خياطة جانبية',
                'slug' => 'velvettouch-seamless-thermal-warmer-set',
                'subtitle' => 'Ultra-lightweight fleece lining with zero side seams',
                'subtitle_ar' => 'بطانة فليس خفيفة جداً بدون خياطة جانبية لراحة فائقة',
                'description' => 'Invisible warmth under any outfit. Crafted with seamless circular knitting and a velvety brushed interior so you stay warm from morning commute to bedtime.',
                'description_ar' => 'دفء غير مرئي تحت أي ملابس. مصنوع بحياكة دائرية بدون خياطة مع بطانة مخملية دافئة طوال اليوم.',
                'fabric_care' => '70% Nylon Microfiber, 22% Modal, 8% Spandex. Cold gentle wash.',
                'fabric_care_ar' => '70% نايلون مايكروفايبر، 22% مودال، 8% سباندكس. غسيل بارد لطيف.',
                'price' => 690,
                'compare_at_price' => null,
                'stock' => 4,
                'images' => ['/images/thermal-set.jpg'],
                'colors' => [
                    ['name' => 'Espresso', 'hex' => '#3B2C24'],
                    ['name' => 'Dusty Rose', 'hex' => '#C48A84'],
                ],
                'sizes' => ['S/M', 'L/XL'],
                'is_featured' => false,
                'is_bestseller' => true,
                'rating' => 4.8,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'plush-homewear',
                'name' => 'Espresso Trim Plush Fleece Pajama Set',
                'name_ar' => 'بيجاما فليس فاخرة بحواف إسبريسو',
                'slug' => 'espresso-trim-plush-fleece-pajama-set',
                'subtitle' => 'Button-up collared fleece top & relaxed drawstring pants',
                'subtitle_ar' => 'توب بأزرار وياقة أنيقة مع بنطلون مريح برباط وجيوب عميقة',
                'description' => 'Elevated winter sleepwear with timeless contrast piping. Our plush fleece pajama set pairs a tailored notch-collar button-up top with elastic-waist lounge pants and deep side pockets.',
                'description_ar' => 'ملابس نوم شتوية راقية بحواف متباينة أنيقة. بيجاما فليس ناعمة بتوب بأزرار وبنطلون مريح بوسط مطاطي وجيوب جانبية.',
                'fabric_care' => '100% Double-Brushed Polar Fleece (320 GSM). Machine wash cold, low tumble dry.',
                'fabric_care_ar' => 'بولار فليس مزدوج النعومة 100% بكثافة 320 جرام. غسيل بارد.',
                'price' => 1190,
                'compare_at_price' => 1420,
                'stock' => 27,
                'images' => ['/images/plush-homewear.jpg'],
                'colors' => [
                    ['name' => 'Espresso', 'hex' => '#3B2C24'],
                    ['name' => 'Terracotta', 'hex' => '#C45D3E'],
                    ['name' => 'Oatmeal Cream', 'hex' => '#E5DDD0'],
                ],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'is_featured' => true,
                'is_bestseller' => true,
                'rating' => 4.9,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'plush-homewear',
                'name' => 'Hearthside Half-Zip Fleece Lounge Set',
                'name_ar' => 'طقم استرخاء هيرث سايد بنصف سحاب',
                'slug' => 'hearthside-half-zip-fleece-lounge-set',
                'subtitle' => 'Relaxed pullover & wide-leg fleece trousers',
                'subtitle_ar' => 'بلوفر مريح بنصف سحاب مع بنطلون فليس واسع القصة',
                'description' => 'Designed for chilly nights and unhurried weekends. The cozy stand-collar pullover zips up to block drafts, while the wide-leg trousers drape softly without clinging.',
                'description_ar' => 'مصمم لأمسيات الشتاء الباردة وعطلات نهاية الأسبوع. ياقة مرتفعة بسحاب لمنع الهواء البارد مع بنطلون بقصة واسعة ومريحة.',
                'fabric_care' => 'Premium anti-pill coral fleece. Wash cold with similar colors.',
                'fabric_care_ar' => 'كورال فليس مضاد للوبر عالي الجودة. يُغسل بماء بارد.',
                'price' => 1080,
                'compare_at_price' => 1280,
                'stock' => 19,
                'images' => ['/images/plush-homewear.jpg'],
                'colors' => [
                    ['name' => 'Sage', 'hex' => '#4A6B5D'],
                    ['name' => 'Oatmeal Cream', 'hex' => '#E5DDD0'],
                ],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'is_featured' => true,
                'is_bestseller' => false,
                'rating' => 4.8,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'plush-homewear',
                'name' => 'Fireside Belted Sherpa House Robe',
                'name_ar' => 'روب منزلي فايرسايد شيربا بحزام',
                'slug' => 'fireside-belted-sherpa-house-robe',
                'subtitle' => 'Wrap shawl collar robe with deep pockets',
                'subtitle_ar' => 'روب بياقة شال دافئة وحزام خصر وجيوب عميقة',
                'description' => 'Step out of bed straight into plush warmth. Generous shawl collar, secure waist tie, and cloud-soft fleece wrap you in spa-level comfort every winter morning.',
                'description_ar' => 'اشعر بالدفء الفوري فور الاستيقاظ. روب بياقة شال عريضة وحزام خصر محكم وخامة شيربا ناعمة كالمنتجعات الفاخرة.',
                'fabric_care' => '100% Plush Micro-Sherpa. Machine wash cold, tumble dry low.',
                'fabric_care_ar' => 'مايكرو شيربا ناعم 100%. غسيل بارد في الغسالة.',
                'price' => 1320,
                'compare_at_price' => null,
                'stock' => 14,
                'images' => ['/images/plush-homewear.jpg'],
                'colors' => [
                    ['name' => 'Oatmeal Cream', 'hex' => '#E5DDD0'],
                    ['name' => 'Espresso', 'hex' => '#3B2C24'],
                    ['name' => 'Dusty Rose', 'hex' => '#C48A84'],
                ],
                'sizes' => ['S/M', 'L/XL'],
                'is_featured' => false,
                'is_bestseller' => false,
                'rating' => 4.7,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'kids-warmers',
                'name' => 'MiniCloud Kids Wearable Blanket Hoodie',
                'name_ar' => 'هودي بطانية للأطفال ميني كلاود',
                'slug' => 'minicloud-kids-wearable-blanket-hoodie',
                'subtitle' => 'Plush sherpa-lined hoodie + cozy hand warmer pocket',
                'subtitle_ar' => 'هودي مبطن شيربا للأطفال مع جيب دافئ لليدين',
                'description' => 'Kid-approved warmth for movie nights, homework, and chilly mornings! Lightweight enough for active play while keeping little ones snuggly warm with super-soft sherpa lining.',
                'description_ar' => 'دفء مثالي للأطفال أثناء المذاكرة ومشاهدة الأفلام وصباح الشتاء! خفيف للحركة واللعب مع بطانة شيربا فائقة النعومة.',
                'fabric_care' => 'Hypoallergenic microfiber fleece & sherpa. Machine wash cold, gentle cycle.',
                'fabric_care_ar' => 'مايكروفايبر فليس وشيربا مضاد للحساسية. غسيل بارد لطيف.',
                'price' => 890,
                'compare_at_price' => 1090,
                'stock' => 30,
                'images' => ['/images/kids-warmer.jpg'],
                'colors' => [
                    ['name' => 'Sage', 'hex' => '#4A6B5D'],
                    ['name' => 'Terracotta', 'hex' => '#C45D3E'],
                    ['name' => 'Dusty Rose', 'hex' => '#C48A84'],
                ],
                'sizes' => ['4-7 Yrs', '8-12 Yrs'],
                'is_featured' => true,
                'is_bestseller' => true,
                'rating' => 5.0,
                'reviews_count' => 0,
            ],
            [
                'category_slug' => 'kids-warmers',
                'name' => 'Junior Snuggle Thermal Cotton Set',
                'name_ar' => 'طقم حراري قطني للأطفال جونيور سناجل',
                'slug' => 'junior-snuggle-thermal-cotton-set',
                'subtitle' => 'Gentle skin-safe cotton thermal top & pants',
                'subtitle_ar' => 'طقم قطن دافئ وآمن لبشرة الأطفال الحساسة',
                'description' => 'Breathable cotton-fleece thermal set built for school mornings and cozy sleep. Tag-free neckline and soft elastic waistband ensure zero irritation for sensitive skin.',
                'description_ar' => 'طقم قطني مبطن مثالي لصباح المدرسة والنوم الدافئ. ياقة بدون ملصقات مزعجة وخصر مطاطي ناعم لبشرة الأطفال الحساسة.',
                'fabric_care' => '80% Organic Cotton, 20% Soft Poly-Fleece. Machine washable at 30°C.',
                'fabric_care_ar' => '80% قطن عضوي، 20% فليس ناعم. غسيل في الغسالة على 30 درجة.',
                'price' => 550,
                'compare_at_price' => 650,
                'stock' => 3,
                'images' => ['/images/kids-warmer.jpg', '/images/thermal-set.jpg'],
                'colors' => [
                    ['name' => 'Oatmeal Cream', 'hex' => '#E5DDD0'],
                    ['name' => 'Sage', 'hex' => '#4A6B5D'],
                ],
                'sizes' => ['4-6 Yrs', '6-8 Yrs', '8-10 Yrs', '10-12 Yrs'],
                'is_featured' => false,
                'is_bestseller' => false,
                'rating' => 4.8,
                'reviews_count' => 0,
            ],
        ];

        $createdProducts = [];
        $variantsByKey = [];
        $usedSkus = [];

        foreach ($productsData as $pIdx => $item) {
            $category = $categories[$item['category_slug']];
            unset($item['category_slug']);
            $item['category_id'] = $category->id;
            $item['is_active'] = true;

            $product = Product::query()->create($item);
            $createdProducts[] = $product;

            $colors = $product->colors ?: [['name' => 'Default', 'hex' => '#C45D3E']];
            $sizes = $product->sizes ?: ['One Size'];
            $combos = [];
            foreach ($colors as $c) {
                foreach ($sizes as $s) {
                    $combos[] = ['color' => $c['name'], 'hex' => $c['hex'], 'size' => $s];
                }
            }

            $totalDesired = max(1, (int) $item['stock']);
            $comboCount = count($combos);
            $baseEach = intdiv($totalDesired, $comboCount);
            $rem = $totalDesired % $comboCount;

            foreach ($combos as $cIdx => $combo) {
                $variantStock = $baseEach + ($cIdx < $rem ? 1 : 0);
                // Demonstrate a few sold-out size/color options on multi-variant items
                if ($pIdx === 3 && $combo['color'] === 'Charcoal' && $combo['size'] === 'XXL') {
                    $variantStock = 0;
                }
                if ($pIdx === 1 && $combo['color'] === 'Charcoal' && $combo['size'] === 'S/M') {
                    $variantStock = 0;
                }

                $colorCode = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $combo['color']) ?: 'DEF', 0, 3));
                $sizeCode = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $combo['size']) ?: 'OS', 0, 4));
                $skuBase = sprintf('AV-%02d-%s-%s', $product->id, $colorCode, $sizeCode);
                $sku = $skuBase;
                $suffix = 2;
                while (isset($usedSkus[$sku])) {
                    $sku = "{$skuBase}-{$suffix}";
                    $suffix++;
                }
                $usedSkus[$sku] = true;

                $variant = ProductVariant::query()->create([
                    'product_id' => $product->id,
                    'color' => $combo['color'],
                    'color_hex' => $combo['hex'],
                    'size' => $combo['size'],
                    'sku' => $sku,
                    'stock' => $variantStock,
                    'price_override' => null,
                    'is_active' => true,
                ]);

                $variantsByKey["{$product->id}::{$combo['color']}::{$combo['size']}"] = $variant;
            }

            $product->syncStockFromVariants();
        }

        // Sample Orders (first linked to seeded customer with promo code)
        $sampleOrders = [
            [
                'order_number' => 'AV-20261210-1001',
                'user_id' => $customer->id,
                'customer_name' => 'Mariam Tarek',
                'customer_phone' => '01012345678',
                'customer_email' => 'customer@avero.com',
                'governorate' => 'Cairo',
                'address' => '14 El-Thawra St, Heliopolis, Apt 6',
                'notes' => 'Please call before delivery.',
                'coupon' => $warmCoupon,
                'status' => 'delivered',
                'items' => [
                    ['product' => $createdProducts[0], 'color' => 'Terracotta', 'size' => 'One Size', 'qty' => 1],
                    ['product' => $createdProducts[3], 'color' => 'Oatmeal Cream', 'size' => 'M', 'qty' => 1],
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
                    ['product' => $createdProducts[6], 'color' => 'Espresso', 'size' => 'L', 'qty' => 1],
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
                    ['product' => $createdProducts[9], 'color' => 'Sage', 'size' => '8-12 Yrs', 'qty' => 2],
                    ['product' => $createdProducts[0], 'color' => 'Oatmeal Cream', 'size' => 'One Size', 'qty' => 1],
                ],
            ],
        ];

        foreach ($sampleOrders as $sample) {
            $subtotal = 0;
            $itemsPayload = [];
            foreach ($sample['items'] as $entry) {
                $p = $entry['product'];
                $variant = $variantsByKey["{$p->id}::{$entry['color']}::{$entry['size']}"] ?? null;
                $lineTotal = $p->price * $entry['qty'];
                $subtotal += $lineTotal;
                $itemsPayload[] = [
                    'product_id' => $p->id,
                    'product_variant_id' => $variant?->id,
                    'product_name' => $p->name,
                    'product_image' => $p->images[0] ?? null,
                    'color' => $entry['color'],
                    'size' => $entry['size'],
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
            $shippingFee = $discountedSubtotal >= 2000 ? 0 : 85;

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

        // Real Customer Reviews across products
        $reviewsSeed = [
            [
                'product' => $createdProducts[0],
                'user_id' => $customer->id,
                'author_name' => 'Mariam Tarek',
                'author_city' => 'Cairo',
                'rating' => 5,
                'title' => 'Replaced my heavy winter blanket!',
                'comment' => 'The CloudHug Sherpa Hoodie literally replaced my heavy blanket while working from home. Super soft and zero shedding after washing!',
                'is_verified_purchase' => true,
            ],
            [
                'product' => $createdProducts[0],
                'user_id' => null,
                'author_name' => 'Omar Sherif',
                'author_city' => 'Giza',
                'rating' => 5,
                'title' => 'Warmest hoodie I own',
                'comment' => 'Bought the Terracotta one for late night gaming and studying. Deep pockets fit my phone and hands easily.',
                'is_verified_purchase' => false,
            ],
            [
                'product' => $createdProducts[3],
                'user_id' => $customer->id,
                'author_name' => 'Mariam Tarek',
                'author_city' => 'Cairo',
                'rating' => 5,
                'title' => 'Warm without feeling bulky',
                'comment' => 'Fits true to size and the fleece inside feels gentle on skin all day.',
                'is_verified_purchase' => true,
            ],
            [
                'product' => $createdProducts[3],
                'user_id' => null,
                'author_name' => 'Youssef Nabil',
                'author_city' => 'Alexandria',
                'rating' => 5,
                'title' => 'Lifesaver in Alexandria winter',
                'comment' => 'Alexandria wind is brutal in December, and the Ribbed Thermal Set keeps me warm all day under a light jacket. Delivered in 2 days.',
                'is_verified_purchase' => false,
            ],
            [
                'product' => $createdProducts[9],
                'user_id' => null,
                'author_name' => 'Hana Mostafa',
                'author_city' => 'Giza',
                'rating' => 5,
                'title' => 'My kids refuse to take it off',
                'comment' => 'Ordered the MiniCloud hoodie for my two kids. Packaging was lovely and Cash on Delivery was effortless.',
                'is_verified_purchase' => false,
            ],
            [
                'product' => $createdProducts[6],
                'user_id' => null,
                'author_name' => 'Salma El-Sherif',
                'author_city' => 'Mansoura',
                'rating' => 5,
                'title' => 'Premium stitching & true colors',
                'comment' => 'Finally an Egyptian brand doing real winter wearable warmers with premium stitching and true-to-photo colors.',
                'is_verified_purchase' => false,
            ],
            [
                'product' => $createdProducts[1],
                'user_id' => null,
                'author_name' => 'Nourhan Adel',
                'author_city' => 'Cairo',
                'rating' => 5,
                'title' => 'Two-way zipper is genius',
                'comment' => 'So easy to slip on over pajamas in the morning without messing up my hair.',
                'is_verified_purchase' => false,
            ],
            [
                'product' => $createdProducts[7],
                'user_id' => null,
                'author_name' => 'Dina Khaled',
                'author_city' => 'Tanta',
                'rating' => 4,
                'title' => 'Super cozy lounge set',
                'comment' => 'Love the Sage color and wide-leg cut. Would love even more colors soon.',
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

        $this->call(ShippingZoneSeeder::class);

        StorefrontCache::flush();
    }

    /**
     * Local development keeps the easy demo password; any other environment uses the
     * password from .env, or a random one that is printed once so it never ships in code.
     */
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
