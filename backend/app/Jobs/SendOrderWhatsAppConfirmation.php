<?php

namespace App\Jobs;

use App\Models\Order;
use App\Models\Setting;
use App\Services\EvolutionWhatsAppService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class SendOrderWhatsAppConfirmation implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [15, 60, 180];

    public function __construct(
        public int $orderId,
        public bool $force = false,
        public bool $notifyAdmin = true
    ) {}

    public function handle(EvolutionWhatsAppService $whatsApp): void
    {
        $order = Order::query()->with('items')->find($this->orderId);
        if (! $order) {
            return;
        }

        if (! $this->force && ! $whatsApp->isAutoEnabled()) {
            $order->forceFill(['whatsapp_status' => 'skipped'])->save();

            return;
        }

        if (! $whatsApp->isConfigured()) {
            $order->forceFill(['whatsapp_status' => 'skipped'])->save();

            return;
        }

        // Safe rate-limit gap so burst orders never blast WhatsApp at once
        $gapSeconds = max(0, min(60, (int) config('services.evolution.safe_gap_seconds', 8)));
        if ($gapSeconds > 0) {
            $lastSentAt = (int) Cache::get('evolution_whatsapp_last_sent_at', 0);
            $elapsed = time() - $lastSentAt;
            if ($lastSentAt > 0 && $elapsed < $gapSeconds) {
                $this->release($gapSeconds - $elapsed);

                return;
            }
        }

        $message = $whatsApp->buildCustomerOrderMessage($order);
        $result = $whatsApp->sendText($order->customer_phone, $message);

        if ($result['ok']) {
            Cache::put('evolution_whatsapp_last_sent_at', time(), 300);
            $order->forceFill([
                'whatsapp_status' => 'sent',
                'whatsapp_sent_at' => now(),
            ])->save();
        } else {
            $order->forceFill(['whatsapp_status' => 'failed'])->save();
            Log::warning('WhatsApp order confirmation failed', [
                'order_number' => $order->order_number,
                'error' => $result['error'] ?? 'Unknown error',
            ]);
            throw new \RuntimeException($result['error'] ?? 'WhatsApp send failed.');
        }

        // Optionally notify the store admin number
        if ($this->notifyAdmin && $whatsApp->shouldNotifyAdmin()) {
            $adminPhone = (string) Setting::getValue('whatsapp_number', '');
            $normalizedAdmin = $whatsApp->normalizePhone($adminPhone);
            $normalizedCustomer = $whatsApp->normalizePhone($order->customer_phone);

            if ($normalizedAdmin !== '' && $normalizedAdmin !== $normalizedCustomer) {
                $whatsApp->sendText($adminPhone, $whatsApp->buildAdminOrderMessage($order));
            }
        }
    }
}
