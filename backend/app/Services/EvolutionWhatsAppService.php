<?php

namespace App\Services;

use App\Models\Order;
use App\Models\RestockAlert;
use App\Models\Setting;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class EvolutionWhatsAppService
{
    public function baseUrl(): string
    {
        return rtrim((string) config('services.evolution.url', ''), '/');
    }

    public function apiKey(): string
    {
        return (string) config('services.evolution.api_key', '');
    }

    public function instance(): string
    {
        return (string) config('services.evolution.instance', 'avero');
    }

    public function isConfigured(): bool
    {
        return $this->baseUrl() !== '' && $this->apiKey() !== '' && $this->instance() !== '';
    }

    public function isAutoEnabled(): bool
    {
        $setting = Setting::getValue('whatsapp_auto_confirm', null);
        $enabled = $setting !== null
            ? filter_var($setting, FILTER_VALIDATE_BOOLEAN)
            : (bool) config('services.evolution.enabled', false);

        return $enabled && $this->isConfigured();
    }

    public function shouldNotifyAdmin(): bool
    {
        $setting = Setting::getValue('whatsapp_notify_admin', null);

        return $setting !== null
            ? filter_var($setting, FILTER_VALIDATE_BOOLEAN)
            : (bool) config('services.evolution.notify_admin', true);
    }

    public function messageLang(): string
    {
        $lang = strtolower((string) Setting::getValue('whatsapp_message_lang', 'both'));

        return in_array($lang, ['ar', 'en', 'both'], true) ? $lang : 'both';
    }

    public function normalizePhone(?string $rawPhone): string
    {
        $digits = preg_replace('/\D+/', '', (string) $rawPhone) ?? '';
        if ($digits === '') {
            return '';
        }
        if (str_starts_with($digits, '00')) {
            $digits = substr($digits, 2);
        }
        if (str_starts_with($digits, '20')) {
            return $digits;
        }
        if (str_starts_with($digits, '0') && strlen($digits) === 11) {
            return '20'.substr($digits, 1);
        }

        return $digits;
    }

    public function sendText(string $phone, string $text): array
    {
        if (! $this->isConfigured()) {
            return [
                'ok' => false,
                'error' => 'Evolution API is not configured. Set EVOLUTION_API_URL, EVOLUTION_API_KEY, and EVOLUTION_API_INSTANCE in backend/.env.',
            ];
        }

        $number = $this->normalizePhone($phone);
        if ($number === '') {
            return [
                'ok' => false,
                'error' => 'Invalid recipient phone number.',
            ];
        }

        $endpoint = "{$this->baseUrl()}/message/sendText/".rawurlencode($this->instance());
        $delayMs = max(0, min(5000, (int) config('services.evolution.delay_ms', 1200)));

        try {
            $response = Http::timeout(20)
                ->withHeaders([
                    'apikey' => $this->apiKey(),
                    'Accept' => 'application/json',
                ])
                ->post($endpoint, [
                    'number' => $number,
                    'text' => $text,
                    'delay' => $delayMs,
                    'linkPreview' => false,
                ]);

            if ($response->successful()) {
                return [
                    'ok' => true,
                    'number' => $number,
                    'data' => $response->json(),
                ];
            }

            $errorMessage = $response->json('message')
                ?? $response->json('error')
                ?? "HTTP {$response->status()}";

            Log::warning('Evolution WhatsApp send failed', [
                'endpoint' => $endpoint,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            return [
                'ok' => false,
                'error' => is_array($errorMessage) ? json_encode($errorMessage) : (string) $errorMessage,
                'status' => $response->status(),
            ];
        } catch (\Throwable $e) {
            Log::error('Evolution WhatsApp connection error', [
                'endpoint' => $endpoint,
                'error' => $e->getMessage(),
            ]);

            return [
                'ok' => false,
                'error' => $e->getMessage(),
            ];
        }
    }

    public function getConnectionState(): array
    {
        if (! $this->isConfigured()) {
            return [
                'configured' => false,
                'state' => 'not_configured',
                'instance' => $this->instance(),
                'url' => $this->baseUrl(),
            ];
        }

        $endpoint = "{$this->baseUrl()}/instance/connectionState/".rawurlencode($this->instance());

        try {
            $response = Http::timeout(10)
                ->withHeaders([
                    'apikey' => $this->apiKey(),
                    'Accept' => 'application/json',
                ])
                ->get($endpoint);

            if ($response->status() === 404) {
                return [
                    'configured' => true,
                    'state' => 'not_created',
                    'instance' => $this->instance(),
                    'url' => $this->baseUrl(),
                ];
            }

            if (! $response->successful()) {
                return [
                    'configured' => true,
                    'state' => 'unreachable',
                    'instance' => $this->instance(),
                    'url' => $this->baseUrl(),
                    'error' => (string) ($response->json('message') ?? "HTTP {$response->status()}"),
                ];
            }

            $data = $response->json() ?? [];
            $state = (string) ($data['instance']['state'] ?? $data['state'] ?? 'close');

            return [
                'configured' => true,
                'state' => $state,
                'instance' => $this->instance(),
                'url' => $this->baseUrl(),
            ];
        } catch (\Throwable $e) {
            return [
                'configured' => true,
                'state' => 'unreachable',
                'instance' => $this->instance(),
                'url' => $this->baseUrl(),
                'error' => $e->getMessage(),
            ];
        }
    }

    public function getConnectQr(): array
    {
        if (! $this->isConfigured()) {
            return [
                'ok' => false,
                'error' => 'Evolution API is not configured in backend/.env.',
            ];
        }

        try {
            // Ensure instance exists first if needed
            $state = $this->getConnectionState();
            if (($state['state'] ?? '') === 'not_created') {
                Http::timeout(15)
                    ->withHeaders([
                        'apikey' => $this->apiKey(),
                        'Accept' => 'application/json',
                    ])
                    ->post("{$this->baseUrl()}/instance/create", [
                        'instanceName' => $this->instance(),
                        'integration' => 'WHATSAPP-BAILEYS',
                        'qrcode' => true,
                    ]);
            }

            $response = Http::timeout(15)
                ->withHeaders([
                    'apikey' => $this->apiKey(),
                    'Accept' => 'application/json',
                ])
                ->get("{$this->baseUrl()}/instance/connect/".rawurlencode($this->instance()));

            if (! $response->successful()) {
                return [
                    'ok' => false,
                    'error' => (string) ($response->json('message') ?? "HTTP {$response->status()}"),
                ];
            }

            $data = $response->json() ?? [];

            return [
                'ok' => true,
                'base64' => $data['base64'] ?? $data['qrcode']['base64'] ?? null,
                'code' => $data['code'] ?? $data['qrcode']['code'] ?? null,
                'pairing_code' => $data['pairingCode'] ?? null,
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'error' => $e->getMessage(),
            ];
        }
    }

    public function logoutInstance(): array
    {
        if (! $this->isConfigured()) {
            return ['ok' => false, 'error' => 'Evolution API is not configured.'];
        }

        try {
            $response = Http::timeout(10)
                ->withHeaders([
                    'apikey' => $this->apiKey(),
                    'Accept' => 'application/json',
                ])
                ->delete("{$this->baseUrl()}/instance/logout/".rawurlencode($this->instance()));

            return [
                'ok' => $response->successful(),
                'error' => $response->successful() ? null : (string) ($response->json('message') ?? "HTTP {$response->status()}"),
            ];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    public function buildCustomerOrderMessage(Order $order, ?string $lang = null): string
    {
        $lang = $lang ?: $this->messageLang();
        $storeName = (string) Setting::getValue('store_name', 'Avero');
        $order->loadMissing('items');

        $itemsText = $order->items
            ->map(function ($item) {
                $opts = trim(implode(' / ', array_filter([$item->color, $item->size])));

                return '• '.$item->product_name.($opts !== '' ? " ({$opts})" : '')." x{$item->quantity}";
            })
            ->implode("\n");

        $total = number_format((float) $order->total, 0).' EGP';

        if ($lang === 'en') {
            return implode("\n", array_filter([
                "Hi {$order->customer_name} 👋",
                "Thank you for ordering from *{$storeName}*! Your order *{$order->order_number}* has been received.",
                $itemsText !== '' ? "\nItems:\n{$itemsText}" : null,
                "\nTotal (Cash on Delivery): *{$total}*",
                "Address: {$order->governorate} - {$order->address}",
                "\nPlease reply *1* to confirm your order or let us know if you need any changes.",
            ]));
        }

        if ($lang === 'ar') {
            return implode("\n", array_filter([
                "أهلاً {$order->customer_name} 👋",
                "شكراً لطلبك من *{$storeName}*! تم استلام طلبك رقم *{$order->order_number}* بنجاح.",
                $itemsText !== '' ? "\nالمنتجات:\n{$itemsText}" : null,
                "\nالإجمالي عند الاستلام: *{$total}*",
                "العنوان: {$order->governorate} - {$order->address}",
                "\nممكن ترد بـ *1* لتأكيد الطلب أو تبلغنا لو فيه أي تعديل؟",
            ]));
        }

        return implode("\n", array_filter([
            "Hi {$order->customer_name} 👋",
            "Your *{$storeName}* order *{$order->order_number}* has been received!",
            "تم استلام طلبك رقم *{$order->order_number}* من *{$storeName}* بنجاح.",
            $itemsText !== '' ? "\nItems / المنتجات:\n{$itemsText}" : null,
            "\nTotal (COD) / الإجمالي: *{$total}*",
            "Address: {$order->governorate} - {$order->address}",
            "\nReply *1* to confirm • رد بـ *1* لتأكيد الطلب",
        ]));
    }

    public function buildRestockMessage(RestockAlert $alert, string $productUrl): string
    {
        $storeName = (string) Setting::getValue('store_name', 'Avero');
        $product = $alert->product;
        $size = $alert->size ? " ({$alert->size})" : '';
        $nameAr = $product->name_ar ?: $product->name;

        $en = "Good news! *{$product->name}*{$size} is back in stock at *{$storeName}*.";
        $ar = "خبر حلو! *{$nameAr}*{$size} متوفر تاني في *{$storeName}*.";

        return implode("\n\n", match ($this->messageLang()) {
            'en' => [$en, $productUrl],
            'ar' => [$ar, $productUrl],
            default => [$en, $ar, $productUrl],
        });
    }

    public function buildAdminOrderMessage(Order $order): string
    {
        $order->loadMissing('items');
        $itemsCount = $order->items->sum('quantity');
        $total = number_format((float) $order->total, 0).' EGP';

        return implode("\n", [
            "🛒 *New Order — {$order->order_number}*",
            "Customer: {$order->customer_name}",
            "Phone: {$order->customer_phone}",
            "Governorate: {$order->governorate}",
            "Items: {$itemsCount} | Total: *{$total}*",
        ]);
    }
}
