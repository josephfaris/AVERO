<?php

namespace Database\Seeders;

use App\Models\ShippingZone;
use App\Support\StorefrontCache;
use Illuminate\Database\Seeder;

class ShippingZoneSeeder extends Seeder
{
    public function run(): void
    {
        $zones = [
            ['governorate' => 'Cairo', 'name_ar' => 'القاهرة', 'shipping_fee' => 60, 'estimated_days' => '1–2 days', 'estimated_days_ar' => '1–2 يوم', 'sort_order' => 1],
            ['governorate' => 'Giza', 'name_ar' => 'الجيزة', 'shipping_fee' => 60, 'estimated_days' => '1–2 days', 'estimated_days_ar' => '1–2 يوم', 'sort_order' => 2],
            ['governorate' => 'Qalyubia', 'name_ar' => 'القليوبية', 'shipping_fee' => 65, 'estimated_days' => '1–3 days', 'estimated_days_ar' => '1–3 أيام', 'sort_order' => 3],
            ['governorate' => 'Alexandria', 'name_ar' => 'الإسكندرية', 'shipping_fee' => 75, 'estimated_days' => '2–3 days', 'estimated_days_ar' => '2–3 أيام', 'sort_order' => 4],
            ['governorate' => 'Dakahlia', 'name_ar' => 'الدقهلية', 'shipping_fee' => 75, 'estimated_days' => '2–3 days', 'estimated_days_ar' => '2–3 أيام', 'sort_order' => 5],
            ['governorate' => 'Sharqia', 'name_ar' => 'الشرقية', 'shipping_fee' => 75, 'estimated_days' => '2–3 days', 'estimated_days_ar' => '2–3 أيام', 'sort_order' => 6],
            ['governorate' => 'Gharbia', 'name_ar' => 'الغربية', 'shipping_fee' => 75, 'estimated_days' => '2–3 days', 'estimated_days_ar' => '2–3 أيام', 'sort_order' => 7],
            ['governorate' => 'Monufia', 'name_ar' => 'المنوفية', 'shipping_fee' => 75, 'estimated_days' => '2–3 days', 'estimated_days_ar' => '2–3 أيام', 'sort_order' => 8],
            ['governorate' => 'Beheira', 'name_ar' => 'البحيرة', 'shipping_fee' => 75, 'estimated_days' => '2–3 days', 'estimated_days_ar' => '2–3 أيام', 'sort_order' => 9],
            ['governorate' => 'Damietta', 'name_ar' => 'دمياط', 'shipping_fee' => 80, 'estimated_days' => '2–4 days', 'estimated_days_ar' => '2–4 أيام', 'sort_order' => 10],
            ['governorate' => 'Kafr El Sheikh', 'name_ar' => 'كفر الشيخ', 'shipping_fee' => 80, 'estimated_days' => '2–4 days', 'estimated_days_ar' => '2–4 أيام', 'sort_order' => 11],
            ['governorate' => 'Ismailia', 'name_ar' => 'الإسماعيلية', 'shipping_fee' => 85, 'estimated_days' => '2–4 days', 'estimated_days_ar' => '2–4 أيام', 'sort_order' => 12],
            ['governorate' => 'Suez', 'name_ar' => 'السويس', 'shipping_fee' => 85, 'estimated_days' => '2–4 days', 'estimated_days_ar' => '2–4 أيام', 'sort_order' => 13],
            ['governorate' => 'Port Said', 'name_ar' => 'بورسعيد', 'shipping_fee' => 85, 'estimated_days' => '2–4 days', 'estimated_days_ar' => '2–4 أيام', 'sort_order' => 14],
            ['governorate' => 'Fayoum', 'name_ar' => 'الفيوم', 'shipping_fee' => 85, 'estimated_days' => '2–4 days', 'estimated_days_ar' => '2–4 أيام', 'sort_order' => 15],
            ['governorate' => 'Beni Suef', 'name_ar' => 'بني سويف', 'shipping_fee' => 85, 'estimated_days' => '2–4 days', 'estimated_days_ar' => '2–4 أيام', 'sort_order' => 16],
            ['governorate' => 'Minya', 'name_ar' => 'المنيا', 'shipping_fee' => 95, 'estimated_days' => '3–5 days', 'estimated_days_ar' => '3–5 أيام', 'sort_order' => 17],
            ['governorate' => 'Assiut', 'name_ar' => 'أسيوط', 'shipping_fee' => 95, 'estimated_days' => '3–5 days', 'estimated_days_ar' => '3–5 أيام', 'sort_order' => 18],
            ['governorate' => 'Sohag', 'name_ar' => 'سوهاج', 'shipping_fee' => 95, 'estimated_days' => '3–5 days', 'estimated_days_ar' => '3–5 أيام', 'sort_order' => 19],
            ['governorate' => 'Qena', 'name_ar' => 'قنا', 'shipping_fee' => 100, 'estimated_days' => '3–5 days', 'estimated_days_ar' => '3–5 أيام', 'sort_order' => 20],
            ['governorate' => 'Luxor', 'name_ar' => 'الأقصر', 'shipping_fee' => 105, 'estimated_days' => '3–5 days', 'estimated_days_ar' => '3–5 أيام', 'sort_order' => 21],
            ['governorate' => 'Aswan', 'name_ar' => 'أسوان', 'shipping_fee' => 110, 'estimated_days' => '3–5 days', 'estimated_days_ar' => '3–5 أيام', 'sort_order' => 22],
            ['governorate' => 'Red Sea', 'name_ar' => 'البحر الأحمر', 'shipping_fee' => 120, 'estimated_days' => '4–6 days', 'estimated_days_ar' => '4–6 أيام', 'sort_order' => 23],
            ['governorate' => 'Matrouh', 'name_ar' => 'مطروح', 'shipping_fee' => 120, 'estimated_days' => '4–6 days', 'estimated_days_ar' => '4–6 أيام', 'sort_order' => 24],
            ['governorate' => 'New Valley', 'name_ar' => 'الوادي الجديد', 'shipping_fee' => 130, 'estimated_days' => '4–6 days', 'estimated_days_ar' => '4–6 أيام', 'sort_order' => 25],
            ['governorate' => 'North Sinai', 'name_ar' => 'شمال سيناء', 'shipping_fee' => 130, 'estimated_days' => '4–6 days', 'estimated_days_ar' => '4–6 أيام', 'sort_order' => 26],
            ['governorate' => 'South Sinai', 'name_ar' => 'جنوب سيناء', 'shipping_fee' => 125, 'estimated_days' => '4–6 days', 'estimated_days_ar' => '4–6 أيام', 'sort_order' => 27],
        ];

        foreach ($zones as $zone) {
            ShippingZone::query()->updateOrCreate(
                ['governorate' => $zone['governorate']],
                [
                    'name_ar' => $zone['name_ar'],
                    'shipping_fee' => $zone['shipping_fee'],
                    'estimated_days' => $zone['estimated_days'],
                    'estimated_days_ar' => $zone['estimated_days_ar'],
                    'is_active' => true,
                    'sort_order' => $zone['sort_order'],
                ]
            );
        }

        StorefrontCache::flush();
    }
}
