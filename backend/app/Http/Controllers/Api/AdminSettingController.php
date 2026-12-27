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
            'store_name' => Setting::getValue('store_name', 'Avero'),
            'admin_order_email' => (string) Setting::getValue('admin_order_email', config('mail.admin_address')),
            'free_shipping_threshold' => (float) Setting::getValue('free_shipping_threshold', 2000),
            'shipping_fee' => (float) Setting::getValue('shipping_fee', 85),
            'announcement_text' => Setting::getValue('announcement_text', 'Free Shipping across Egypt on orders over 2,000 EGP • Cash on Delivery Available'),
            'announcement_text_ar' => Setting::getValue('announcement_text_ar', 'شحن مجاني لجميع محافظات مصر للطلبات فوق 2,000 ج.م • متاح الدفع عند الاستلام'),
            'whatsapp_number' => Setting::getValue('whatsapp_number', ''),
            'whatsapp_auto_confirm' => filter_var(
                Setting::getValue('whatsapp_auto_confirm', config('services.evolution.enabled', false)),
                FILTER_VALIDATE_BOOLEAN
            ),
            'whatsapp_notify_admin' => filter_var(
                Setting::getValue('whatsapp_notify_admin', config('services.evolution.notify_admin', true)),
                FILTER_VALIDATE_BOOLEAN
            ),
            'whatsapp_message_lang' => Setting::getValue('whatsapp_message_lang', 'both'),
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
            'whatsapp_number' => ['nullable', 'string', 'max:30', function ($attribute, $value, $fail) {
                $digits = strlen((string) preg_replace('/\D+/', '', (string) $value));
                if ($digits < 10 || $digits > 15) {
                    $fail('Enter a valid WhatsApp number, for example 01012345678, or leave it empty. / اكتب رقم واتساب صحيح أو سيبه فاضي.');
                }
            }],
            'whatsapp_auto_confirm' => ['nullable', 'boolean'],
            'whatsapp_notify_admin' => ['nullable', 'boolean'],
            'whatsapp_message_lang' => ['nullable', 'string', 'in:ar,en,both'],
        ]);

        // An emptied field arrives as null; save it as empty so the old number is really removed
        if (array_key_exists('whatsapp_number', $validated)) {
            $validated['whatsapp_number'] = trim((string) $validated['whatsapp_number']);
        }

        foreach ($validated as $key => $value) {
            if ($value !== null) {
                Setting::setValue($key, is_bool($value) ? ($value ? '1' : '0') : $value);
            }
        }

        StorefrontCache::flush();

        return $this->index();
    }
}
