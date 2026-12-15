<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ShippingZone;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminShippingZoneController extends Controller
{
    public function index(): JsonResponse
    {
        $zones = ShippingZone::query()
            ->orderBy('sort_order')
            ->orderBy('governorate')
            ->get();

        return response()->json($zones);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'governorate' => ['required', 'string', 'max:80', 'unique:shipping_zones,governorate'],
            'name_ar' => ['required', 'string', 'max:100'],
            'shipping_fee' => ['required', 'numeric', 'min:0'],
            'estimated_days' => ['nullable', 'string', 'max:40'],
            'estimated_days_ar' => ['nullable', 'string', 'max:60'],
            'is_active' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $zone = ShippingZone::query()->create([
            'governorate' => trim($validated['governorate']),
            'name_ar' => trim($validated['name_ar']),
            'shipping_fee' => round((float) $validated['shipping_fee'], 2),
            'estimated_days' => trim((string) ($validated['estimated_days'] ?? '2–4 days')) ?: '2–4 days',
            'estimated_days_ar' => trim((string) ($validated['estimated_days_ar'] ?? '2–4 أيام')) ?: '2–4 أيام',
            'is_active' => $request->boolean('is_active', true),
            'sort_order' => (int) ($validated['sort_order'] ?? 50),
        ]);

        StorefrontCache::flush();

        return response()->json($zone, 201);
    }

    public function bulkUpdate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'zones' => ['required', 'array', 'min:1'],
            'zones.*.id' => ['required', 'integer', 'exists:shipping_zones,id'],
            'zones.*.shipping_fee' => ['required', 'numeric', 'min:0'],
            'zones.*.estimated_days' => ['nullable', 'string', 'max:40'],
            'zones.*.estimated_days_ar' => ['nullable', 'string', 'max:60'],
            'zones.*.is_active' => ['required', 'boolean'],
        ]);

        DB::transaction(function () use ($validated) {
            foreach ($validated['zones'] as $row) {
                $updates = [
                    'shipping_fee' => round((float) $row['shipping_fee'], 2),
                    'is_active' => (bool) $row['is_active'],
                ];
                if (array_key_exists('estimated_days', $row) && $row['estimated_days'] !== null) {
                    $updates['estimated_days'] = trim((string) $row['estimated_days']) ?: '2–4 days';
                }
                if (array_key_exists('estimated_days_ar', $row) && $row['estimated_days_ar'] !== null) {
                    $updates['estimated_days_ar'] = trim((string) $row['estimated_days_ar']) ?: '2–4 أيام';
                }

                ShippingZone::query()->where('id', $row['id'])->update($updates);
            }
        });

        StorefrontCache::flush();

        return $this->index();
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $zone = ShippingZone::query()->findOrFail($id);

        $validated = $request->validate([
            'governorate' => ['required', 'string', 'max:80', Rule::unique('shipping_zones', 'governorate')->ignore($zone->id)],
            'name_ar' => ['required', 'string', 'max:100'],
            'shipping_fee' => ['required', 'numeric', 'min:0'],
            'estimated_days' => ['nullable', 'string', 'max:40'],
            'estimated_days_ar' => ['nullable', 'string', 'max:60'],
            'is_active' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $zone->update([
            'governorate' => trim($validated['governorate']),
            'name_ar' => trim($validated['name_ar']),
            'shipping_fee' => round((float) $validated['shipping_fee'], 2),
            'estimated_days' => trim((string) ($validated['estimated_days'] ?? $zone->estimated_days)) ?: '2–4 days',
            'estimated_days_ar' => trim((string) ($validated['estimated_days_ar'] ?? $zone->estimated_days_ar)) ?: '2–4 أيام',
            'is_active' => $request->boolean('is_active', $zone->is_active),
            'sort_order' => (int) ($validated['sort_order'] ?? $zone->sort_order),
        ]);

        StorefrontCache::flush();

        return response()->json($zone->fresh());
    }

    public function destroy(int $id): JsonResponse
    {
        $zone = ShippingZone::query()->findOrFail($id);
        $zone->delete();
        StorefrontCache::flush();

        return response()->json([
            'message' => 'Shipping zone deleted.',
        ]);
    }
}
