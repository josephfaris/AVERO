<?php

use App\Support\StorefrontCache;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Replace the saved announcement only where it is still the old free-shipping default,
     * so text the store owner wrote is never overwritten.
     */
    public function up(): void
    {
        $replacements = [
            'announcement_text' => [
                'Free Shipping across Egypt on orders over 2,000 EGP • Cash on Delivery Available',
                'Delivery to all Egyptian governorates • Cash on Delivery Available',
            ],
            'announcement_text_ar' => [
                'شحن مجاني لجميع محافظات مصر للطلبات فوق 2,000 ج.م • متاح الدفع عند الاستلام',
                'توصيل لجميع محافظات مصر • متاح الدفع عند الاستلام',
            ],
        ];

        foreach ($replacements as $key => [$old, $new]) {
            DB::table('settings')
                ->where('key', $key)
                ->where('value', $old)
                ->update(['value' => $new, 'updated_at' => now()]);
        }

        StorefrontCache::flush();
    }

    public function down(): void
    {
        // The offer no longer exists, so its text is not restored.
    }
};
