<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class AdminCouponController extends Controller
{
    public function index(): JsonResponse
    {
        $coupons = Coupon::query()
            ->orderByDesc('is_active')
            ->orderByDesc('id')
            ->get();

        return response()->json($coupons);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validateCoupon($request);
        $coupon = Coupon::query()->create($data);
        StorefrontCache::flush();

        return response()->json($coupon, 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $coupon = Coupon::query()->findOrFail($id);
        $data = $this->validateCoupon($request, $coupon->id);
        $coupon->update($data);
        StorefrontCache::flush();

        return response()->json($coupon->fresh());
    }

    public function destroy(int $id): JsonResponse
    {
        $coupon = Coupon::query()->findOrFail($id);
        $coupon->delete();
        StorefrontCache::flush();

        return response()->json([
            'message' => 'Coupon deleted.',
        ]);
    }

    private function validateCoupon(Request $request, ?int $ignoreId = null): array
    {
        $normalizedCode = strtoupper(trim((string) $request->input('code', '')));
        $request->merge(['code' => $normalizedCode]);

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', Rule::unique('coupons', 'code')->ignore($ignoreId)],
            'description' => ['nullable', 'string', 'max:200'],
            'type' => ['required', 'string', Rule::in(['percentage', 'fixed'])],
            'value' => [
                'required',
                'numeric',
                'min:0.01',
                function (string $attribute, mixed $value, \Closure $fail) use ($request) {
                    if ($request->input('type') === 'percentage' && (float) $value > 100) {
                        $fail('Percentage discount cannot exceed 100%.');
                    }
                },
            ],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'max_discount_amount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        return [
            'code' => $validated['code'],
            'description' => $validated['description'] ?? null,
            'type' => $validated['type'],
            'value' => round((float) $validated['value'], 2),
            'min_order_amount' => round((float) ($validated['min_order_amount'] ?? 0), 2),
            'max_discount_amount' => isset($validated['max_discount_amount']) && $validated['max_discount_amount'] !== ''
                ? round((float) $validated['max_discount_amount'], 2)
                : null,
            'usage_limit' => isset($validated['usage_limit']) && $validated['usage_limit'] !== ''
                ? (int) $validated['usage_limit']
                : null,
            'starts_at' => $validated['starts_at'] ?? null,
            'expires_at' => $this->endOfDayIfDateOnly($validated['expires_at'] ?? null),
            'is_active' => $request->boolean('is_active', true),
        ];
    }

    /**
     * The admin form sends a plain date; the coupon stays valid until that day ends in Egypt.
     */
    private function endOfDayIfDateOnly(?string $value): Carbon|string|null
    {
        if ($value === null || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return $value;
        }

        return Carbon::parse($value, 'Africa/Cairo')->endOfDay()->utc();
    }
}
