<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\RestockAlert;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RestockAlertController extends Controller
{
    public function store(Request $request, string $slug): JsonResponse
    {
        $product = Product::query()->where('slug', $slug)->where('is_active', true)->firstOrFail();

        $validated = $request->validate([
            'contact' => ['required', 'string', 'max:150'],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'size' => ['nullable', 'string', 'max:40'],
        ]);

        $contact = trim($validated['contact']);
        $channel = filter_var($contact, FILTER_VALIDATE_EMAIL) ? 'email' : 'phone';

        if ($channel === 'phone') {
            $digits = preg_replace('/\D+/', '', $contact) ?? '';
            if (strlen($digits) < 9) {
                return response()->json([
                    'message' => 'Please enter a valid phone/WhatsApp number or email address.',
                ], 422);
            }
        }

        $alert = RestockAlert::query()->firstOrCreate(
            [
                'product_id' => $product->id,
                'contact' => $contact,
                'size' => $validated['size'] ?? null,
            ],
            [
                'product_variant_id' => $validated['variant_id'] ?? null,
                'customer_name' => ! empty($validated['customer_name']) ? trim($validated['customer_name']) : null,
                'channel' => $channel,
            ]
        );

        // Asked again after an earlier restock message: wait for the next restock
        if ($alert->notified_at) {
            $alert->update(['notified_at' => null]);
        }

        return response()->json([
            'message' => 'You are on the list! We will notify you once this item is back in stock.',
            'alert' => $alert,
        ], 201);
    }

    public function adminIndex(): JsonResponse
    {
        $alerts = RestockAlert::query()
            ->with([
                'product:id,name,name_ar,slug,stock,images',
                'variant:id,color,size,sku,stock',
            ])
            ->whereNull('notified_at')
            ->orderByDesc('created_at')
            ->limit(200)
            ->get();

        return response()->json([
            'count' => $alerts->count(),
            'data' => $alerts,
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $alert = RestockAlert::query()->findOrFail($id);
        $alert->delete();

        return response()->json(['message' => 'Alert removed.']);
    }
}
