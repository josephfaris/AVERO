<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\SendOrderWhatsAppConfirmation;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\EvolutionWhatsAppService;
use App\Support\StorefrontCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Order::query()->with('items');

        if ($request->filled('status') && $request->string('status')->toString() !== 'all') {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('search')) {
            $search = trim($request->string('search')->toString());
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%")
                    ->orWhere('customer_email', 'like', "%{$search}%")
                    ->orWhere('governorate', 'like', "%{$search}%");
            });
        }

        $orders = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(20);

        return response()->json($orders);
    }

    public function show(int $id): JsonResponse
    {
        $order = Order::query()->with('items')->findOrFail($id);

        return response()->json($order);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(Order::STATUSES)],
        ]);

        $order = DB::transaction(function () use ($id, $validated) {
            $order = Order::query()->with('items')->lockForUpdate()->findOrFail($id);
            $previousStatus = $order->status;
            $nextStatus = $validated['status'];

            if ($previousStatus !== $nextStatus) {
                $productsToSync = [];

                if ($previousStatus !== 'cancelled' && $nextStatus === 'cancelled') {
                    foreach ($order->items as $item) {
                        if ($item->product_variant_id) {
                            $variant = ProductVariant::query()->lockForUpdate()->find($item->product_variant_id);
                            if ($variant) {
                                $variant->increment('stock', $item->quantity);
                                if ($item->product_id) {
                                    $productsToSync[$item->product_id] = true;
                                }
                            }
                        } elseif ($item->product_id) {
                            Product::query()->where('id', $item->product_id)->increment('stock', $item->quantity);
                        }
                    }
                } elseif ($previousStatus === 'cancelled' && $nextStatus !== 'cancelled') {
                    foreach ($order->items as $item) {
                        if ($item->product_variant_id) {
                            $variant = ProductVariant::query()->lockForUpdate()->find($item->product_variant_id);
                            if ($variant) {
                                if ($variant->stock < $item->quantity) {
                                    throw ValidationException::withMessages([
                                        'status' => ["Insufficient stock for {$item->product_name} ({$variant->color} / {$variant->size}) to reactivate this order."],
                                    ]);
                                }
                                $variant->decrement('stock', $item->quantity);
                                if ($item->product_id) {
                                    $productsToSync[$item->product_id] = true;
                                }
                            }
                        } elseif ($item->product_id) {
                            $product = Product::query()->lockForUpdate()->find($item->product_id);
                            if ($product) {
                                if ($product->stock < $item->quantity) {
                                    throw ValidationException::withMessages([
                                        'status' => ["Insufficient stock for {$item->product_name} to reactivate this order."],
                                    ]);
                                }
                                $product->decrement('stock', $item->quantity);
                            }
                        }
                    }
                }

                foreach (array_keys($productsToSync) as $productId) {
                    Product::query()->find($productId)?->syncStockFromVariants();
                }

                $order->update(['status' => $nextStatus]);
            }

            return $order->fresh('items');
        });

        StorefrontCache::flush();

        return response()->json([
            'message' => 'Order status updated.',
            'order' => $order,
        ]);
    }

    public function sendWhatsApp(int $id, EvolutionWhatsAppService $whatsApp): JsonResponse
    {
        $order = Order::query()->with('items')->findOrFail($id);

        if (! $whatsApp->isConfigured()) {
            return response()->json([
                'message' => 'Evolution API is not configured. Set EVOLUTION_API_URL, EVOLUTION_API_KEY, and EVOLUTION_API_INSTANCE in backend/.env.',
            ], 422);
        }

        $result = $whatsApp->sendText(
            $order->customer_phone,
            $whatsApp->buildCustomerOrderMessage($order)
        );

        if ($result['ok']) {
            $order->forceFill([
                'whatsapp_status' => 'sent',
                'whatsapp_sent_at' => now(),
            ])->save();

            return response()->json([
                'message' => 'WhatsApp confirmation sent via Evolution API.',
                'order' => $order->fresh('items'),
            ]);
        }

        $order->forceFill(['whatsapp_status' => 'failed'])->save();

        return response()->json([
            'message' => $result['error'] ?? 'Could not send WhatsApp message.',
            'order' => $order->fresh('items'),
        ], 422);
    }

    public function destroy(int $id): JsonResponse
    {
        $order = Order::query()->findOrFail($id);
        $order->delete();

        return response()->json([
            'message' => 'Order deleted.',
        ]);
    }
}
