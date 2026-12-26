<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\SendOrderWhatsAppConfirmation;
use App\Mail\NewOrderAdminMail;
use App\Mail\OrderConfirmationCustomerMail;
use App\Models\Coupon;
use App\Models\CustomerAddress;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Setting;
use App\Models\ShippingZone;
use App\Services\EvolutionWhatsAppService;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $request->merge(['customer_phone' => $this->latinDigits($request->input('customer_phone'))]);

        $validated = $request->validate([
            'customer_name' => ['required', 'string', 'max:120'],
            'customer_phone' => ['required', 'string', 'max:30', function ($attribute, $value, $fail) {
                $digits = strlen((string) preg_replace('/\D+/', '', (string) $value));
                if ($digits < 10 || $digits > 15) {
                    $fail('Please enter a valid mobile number, for example 01012345678. / اكتب رقم موبايل صحيح.');
                }
            }],
            'customer_email' => ['nullable', 'email', 'max:150'],
            'governorate' => ['required', 'string', 'max:80'],
            'address' => ['required', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:500'],
            'payment_method' => ['nullable', 'string', 'in:cod'],
            'coupon_code' => ['nullable', 'string', 'max:40'],
            'save_address' => ['nullable', 'boolean'],
            'address_label' => ['nullable', 'string', 'max:60'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:20'],
            'items.*.color' => ['nullable', 'string', 'max:60'],
            'items.*.size' => ['nullable', 'string', 'max:40'],
        ]);

        $user = $request->user('sanctum');

        $order = DB::transaction(function () use ($validated, $user, $request) {
            $subtotal = 0.0;
            $lineItems = [];
            $productsToSync = [];

            foreach ($validated['items'] as $entry) {
                $product = Product::query()->lockForUpdate()->findOrFail($entry['product_id']);

                if (! $product->is_active) {
                    throw ValidationException::withMessages([
                        'items' => ["{$product->name} is currently unavailable."],
                    ]);
                }

                $variant = null;
                if (! empty($entry['variant_id'])) {
                    $variant = ProductVariant::query()
                        ->where('product_id', $product->id)
                        ->lockForUpdate()
                        ->findOrFail($entry['variant_id']);
                } else {
                    $hasVariants = ProductVariant::query()->where('product_id', $product->id)->exists();
                    if ($hasVariants) {
                        $variantQuery = ProductVariant::query()->where('product_id', $product->id);
                        if (! empty($entry['color'])) {
                            $variantQuery->where('color', $entry['color']);
                        }
                        if (! empty($entry['size'])) {
                            $variantQuery->where('size', $entry['size']);
                        }
                        $variant = $variantQuery->lockForUpdate()->first();
                        if (! $variant) {
                            throw ValidationException::withMessages([
                                'items' => ["Selected option for {$product->name} is no longer available."],
                            ]);
                        }
                    }
                }

                $qty = (int) $entry['quantity'];

                if ($variant) {
                    if (! $variant->is_active) {
                        throw ValidationException::withMessages([
                            'items' => ["{$product->name} ({$variant->color} / {$variant->size}) is currently unavailable."],
                        ]);
                    }
                    if ($variant->stock < $qty) {
                        throw ValidationException::withMessages([
                            'items' => ["Only {$variant->stock} units left for {$product->name} ({$variant->color} / {$variant->size})."],
                        ]);
                    }

                    $unitPrice = $variant->price_override !== null
                        ? (float) $variant->price_override
                        : (float) $product->price;

                    $variant->decrement('stock', $qty);
                    $productsToSync[$product->id] = $product;
                } else {
                    if ($product->stock < $qty) {
                        throw ValidationException::withMessages([
                            'items' => ["Only {$product->stock} units left for {$product->name}."],
                        ]);
                    }

                    $unitPrice = (float) $product->price;
                    $product->decrement('stock', $qty);
                }

                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal += $lineTotal;

                $images = is_array($product->images) ? $product->images : [];
                $lineItems[] = [
                    'product_id' => $product->id,
                    'product_variant_id' => $variant?->id,
                    'product_name' => $product->name,
                    'product_image' => $images[0] ?? null,
                    'color' => $variant?->color ?? ($entry['color'] ?? null),
                    'size' => $variant?->size ?? ($entry['size'] ?? null),
                    'sku' => $variant?->sku,
                    'unit_price' => $unitPrice,
                    'quantity' => $qty,
                    'line_total' => $lineTotal,
                ];
            }

            foreach ($productsToSync as $product) {
                $product->syncStockFromVariants();
            }

            $coupon = null;
            $discountAmount = 0.0;
            if (! empty($validated['coupon_code'])) {
                $code = strtoupper(trim($validated['coupon_code']));
                $coupon = Coupon::query()->where('code', $code)->lockForUpdate()->first();

                if (! $coupon) {
                    throw ValidationException::withMessages([
                        'coupon_code' => ['Promo code not found.'],
                    ]);
                }

                if ($couponError = $coupon->validateForSubtotal($subtotal)) {
                    throw ValidationException::withMessages([
                        'coupon_code' => [$couponError],
                    ]);
                }

                $discountAmount = $coupon->calculateDiscount($subtotal);
                $coupon->increment('used_count');
            }

            $discountedSubtotal = max(0.0, round($subtotal - $discountAmount, 2));
            $resolvedShipping = ShippingZone::resolveFeeForGovernorate(
                trim($validated['governorate']),
                $discountedSubtotal
            );
            $shippingFee = $resolvedShipping['shipping_fee'];
            $total = round($discountedSubtotal + $shippingFee, 2);

            $orderNumber = $this->generateUniqueOrderNumber();

            $order = Order::query()->create([
                'order_number' => $orderNumber,
                'user_id' => $user?->id,
                'customer_name' => trim($validated['customer_name']),
                'customer_phone' => trim($validated['customer_phone']),
                'customer_email' => ! empty($validated['customer_email']) ? trim($validated['customer_email']) : null,
                'governorate' => trim($validated['governorate']),
                'address' => trim($validated['address']),
                'notes' => ! empty($validated['notes']) ? trim($validated['notes']) : null,
                'payment_method' => $validated['payment_method'] ?? 'cod',
                'coupon_id' => $coupon?->id,
                'coupon_code' => $coupon?->code,
                'status' => 'pending',
                'subtotal' => round($subtotal, 2),
                'discount_amount' => round($discountAmount, 2),
                'shipping_fee' => round($shippingFee, 2),
                'total' => $total,
            ]);

            $order->items()->createMany($lineItems);
            $order->load('items');

            if ($user && $request->boolean('save_address')) {
                $trimmedAddress = trim($validated['address']);
                $exists = CustomerAddress::query()
                    ->where('user_id', $user->id)
                    ->where('governorate', trim($validated['governorate']))
                    ->where('address', $trimmedAddress)
                    ->exists();

                if (! $exists) {
                    $hasAny = CustomerAddress::query()->where('user_id', $user->id)->exists();
                    CustomerAddress::query()->create([
                        'user_id' => $user->id,
                        'label' => trim((string) ($validated['address_label'] ?? 'Home')) ?: 'Home',
                        'recipient_name' => trim($validated['customer_name']),
                        'phone' => trim($validated['customer_phone']),
                        'governorate' => trim($validated['governorate']),
                        'address' => $trimmedAddress,
                        'is_default' => ! $hasAny,
                    ]);
                }
            }

            return $order;
        });

        StorefrontCache::flush();

        $emailQueued = false;
        $adminEmail = Setting::getValue('admin_order_email', config('mail.admin_address', 'admin@avero.com'));

        if (! empty($adminEmail)) {
            try {
                Mail::to($adminEmail)->queue(new NewOrderAdminMail($order));
                $emailQueued = true;
            } catch (\Throwable $e) {
                Log::error('Failed to queue admin order notification email', [
                    'order_number' => $order->order_number,
                    'admin_email' => $adminEmail,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if (! empty($order->customer_email)) {
            try {
                Mail::to($order->customer_email)->queue(new OrderConfirmationCustomerMail($order));
            } catch (\Throwable $e) {
                Log::error('Failed to queue customer order confirmation email', [
                    'order_number' => $order->order_number,
                    'customer_email' => $order->customer_email,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $whatsappQueued = false;
        try {
            $whatsApp = app(EvolutionWhatsAppService::class);
            if ($whatsApp->isAutoEnabled()) {
                SendOrderWhatsAppConfirmation::dispatch($order->id);
                $whatsappQueued = true;
            }
        } catch (\Throwable $e) {
            Log::error('Failed to queue WhatsApp order confirmation', [
                'order_number' => $order->order_number,
                'error' => $e->getMessage(),
            ]);
        }

        return response()->json([
            'message' => 'Order placed successfully.',
            'order' => $order,
            'email_queued' => $emailQueued,
            'email_notified' => $emailQueued,
            'whatsapp_queued' => $whatsappQueued,
        ], 201);
    }

    public function track(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_number' => ['required', 'string', 'max:40'],
            'phone' => ['required', 'string', 'max:30'],
        ]);

        $normalizedPhone = preg_replace('/\D+/', '', (string) $this->latinDigits($validated['phone']));

        $order = Order::query()
            ->with('items')
            ->where('order_number', strtoupper(trim($validated['order_number'])))
            ->first();

        if (! $order || $normalizedPhone === '' || preg_replace('/\D+/', '', $order->customer_phone) !== $normalizedPhone) {
            return response()->json([
                'message' => 'No matching order found. Please check your order number and phone number.',
            ], 404);
        }

        return response()->json([
            'order_number' => $order->order_number,
            'status' => $order->status,
            'customer_name' => $order->customer_name,
            'governorate' => $order->governorate,
            'payment_method' => $order->payment_method,
            'coupon_code' => $order->coupon_code,
            'subtotal' => $order->subtotal,
            'discount_amount' => $order->discount_amount,
            'shipping_fee' => $order->shipping_fee,
            'total' => $order->total,
            'created_at' => $order->created_at,
            'items' => $order->items,
        ]);
    }

    /**
     * Phones are often typed with Arabic digits (٠١٠...); store them as 010...
     */
    private function latinDigits(mixed $value): mixed
    {
        return is_string($value)
            ? strtr($value, array_combine(
                ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'],
                ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
            ))
            : $value;
    }

    private function generateUniqueOrderNumber(): string
    {
        do {
            $candidate = 'AV-'.now()->format('Ymd').'-'.random_int(1000, 9999);
        } while (Order::query()->where('order_number', $candidate)->exists());

        return $candidate;
    }
}
