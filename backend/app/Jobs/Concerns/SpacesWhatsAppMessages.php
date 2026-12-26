<?php

namespace App\Jobs\Concerns;

use DateTimeInterface;
use Illuminate\Support\Facades\Cache;

/**
 * Keeps a safe gap between WhatsApp messages.
 *
 * Waiting for the gap releases the job, and every release counts as an attempt. So these jobs
 * are limited by time and by real errors, not by attempts; otherwise a burst would drop messages.
 */
trait SpacesWhatsAppMessages
{
    public int $maxExceptions = 3;

    public array $backoff = [15, 60, 180];

    public function retryUntil(): DateTimeInterface
    {
        return now()->addHours(12);
    }

    protected function releasedForWhatsAppGap(): bool
    {
        $gapSeconds = max(0, min(60, (int) config('services.evolution.safe_gap_seconds', 8)));
        $elapsed = time() - (int) Cache::get('evolution_whatsapp_last_sent_at', 0);
        if ($elapsed >= $gapSeconds) {
            return false;
        }

        $this->release($gapSeconds - $elapsed);

        return true;
    }

    protected function markWhatsAppSent(): void
    {
        Cache::put('evolution_whatsapp_last_sent_at', time(), 300);
    }
}
