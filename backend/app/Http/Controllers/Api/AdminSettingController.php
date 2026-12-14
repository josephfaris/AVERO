<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminSettingController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'store_name' => Setting::getValue('store_name', 'WarmNest'),
            'admin_order_email' => Setting::getValue('admin_order_email', config('mail.admin_address', 'admin@warmnest.com')),
            'free_shipping_threshold' => (float) Setting::getValue('free_shipping_threshold', 2000),
            'shipping_fee' => (float) Setting::getValue('shipping_fee', 85),
            'announcement_text' => Setting::getValue('announcement_text', 'Free Shipping across Egypt on orders over 2,000 EGP • Cash on Delivery Available'),
            'announcement_text_ar' => Setting::getValue('announcement_text_ar', 'شحن مجاني لجميع محافظات مصر للطلبات فوق 2,000 ج.م • متاح الدفع عند الاستلام'),
            'whatsapp_number' => Setting::getValue('whatsapp_number', '+201000000000'),
            'currency' => Setting::getValue('currency', 'EGP'),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'store_name' => ['nullable', 'string', 'max:80'],
            'admin_order_email' => ['required', 'email', 'max:150'],
            'free_shipping_threshold' => ['required', 'numeric', 'min:0'],
            'shipping_fee' => ['required', 'numeric', 'min:0'],
            'announcement_text' => ['required', 'string', 'max:240'],
            'announcement_text_ar' => ['nullable', 'string', 'max:240'],
            'whatsapp_number' => ['required', 'string', 'max:30'],
        ]);

        foreach ($validated as $key => $value) {
            if ($value !== null) {
                Setting::setValue($key, $value);
            }
        }

        StorefrontCache::flush();

        return $this->index();
    }
}
