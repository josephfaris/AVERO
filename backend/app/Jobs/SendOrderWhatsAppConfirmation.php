<?php

namespace App\Jobs;

use App\Jobs\Concerns\SpacesWhatsAppMessages;
use App\Models\Order;
use App\Models\Setting;
use App\Services\EvolutionWhatsAppService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

class SendOrderWhatsAppConfirmation implements ShouldQueue
{
    use Queueable, SpacesWhatsAppMessages;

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

        if ($this->releasedForWhatsAppGap()) {
            return;
        }

        $message = $whatsApp->buildCustomerOrderMessage($order);
        $result = $whatsApp->sendText($order->customer_phone, $message);

        if ($result['ok']) {
            $this->markWhatsAppSent();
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
