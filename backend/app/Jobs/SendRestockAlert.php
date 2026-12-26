<?php

namespace App\Jobs;

use App\Jobs\Concerns\SpacesWhatsAppMessages;
use App\Mail\BackInStockMail;
use App\Models\RestockAlert;
use App\Services\EvolutionWhatsAppService;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;
use RuntimeException;

class SendRestockAlert implements ShouldBeUnique, ShouldQueue
{
    use Queueable, SpacesWhatsAppMessages;

    public int $uniqueFor = 43200;

    public function __construct(public int $alertId)
    {
    }

    public function uniqueId(): string
    {
        return (string) $this->alertId;
    }

    public function handle(EvolutionWhatsAppService $whatsApp): void
    {
        $alert = RestockAlert::query()->with('product')->find($this->alertId);

        // Sold out again before the message went out: keep the customer waiting for the next restock
        if (! $alert || $alert->notified_at || ! $alert->isBackInStock()) {
            return;
        }

        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');
        $productUrl = "{$frontendUrl}/product/{$alert->product->slug}";

        if ($alert->channel === 'email') {
            Mail::to($alert->contact)->send(new BackInStockMail($alert, $productUrl));
        } else {
            // Without WhatsApp the alert stays pending, so the admin can still see and contact the customer
            if (! $whatsApp->isConfigured() || $this->releasedForWhatsAppGap()) {
                return;
            }

            $result = $whatsApp->sendText($alert->contact, $whatsApp->buildRestockMessage($alert, $productUrl));
            if (! $result['ok']) {
                throw new RuntimeException($result['error'] ?? 'WhatsApp send failed.');
            }
            $this->markWhatsAppSent();
        }

        $alert->update(['notified_at' => now()]);
    }
}
