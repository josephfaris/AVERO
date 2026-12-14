<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CouponController extends Controller
{
    public function validateCode(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'subtotal' => ['required', 'numeric', 'min:0'],
        ]);

        $code = strtoupper(trim($validated['code']));
        $subtotal = (float) $validated['subtotal'];

        $coupon = Coupon::query()->where('code', $code)->first();
        if (! $coupon) {
            return response()->json([
                'message' => 'Promo code not found. Please check the spelling.',
            ], 422);
        }

        if ($error = $coupon->validateForSubtotal($subtotal)) {
            return response()->json([
                'message' => $error,
            ], 422);
        }

        $discountAmount = $coupon->calculateDiscount($subtotal);

        return response()->json([
            'valid' => true,
            'coupon' => [
                'id' => $coupon->id,
                'code' => $coupon->code,
                'description' => $coupon->description,
                'type' => $coupon->type,
                'value' => $coupon->value,
                'min_order_amount' => $coupon->min_order_amount,
                'max_discount_amount' => $coupon->max_discount_amount,
            ],
            'discount_amount' => $discountAmount,
        ]);
    }
}
