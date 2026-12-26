<?php

namespace App\Providers;

use Illuminate\Mail\Events\MessageSending;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Event::listen(MessageSending::class, $this->allowsRecipients(...));
    }

    /**
     * Older installs used sample addresses on avero.com and avero.store, which belong to someone else. Real mail must never
     * go there: it would hand them order details, or a password reset link for the sample admin account.
     */
    private function allowsRecipients(MessageSending $event): bool
    {
        if (in_array(config('mail.default'), ['log', 'array'], true)) {
            return true;
        }

        foreach ($event->message->getTo() as $recipient) {
            if (preg_match('/@avero\.(com|store)$/i', $recipient->getAddress())) {
                Log::warning('Email not sent: replace the sample address in Admin > Settings or the admin account.', [
                    'to' => $recipient->getAddress(),
                    'subject' => $event->message->getSubject(),
                ]);

                return false;
            }
        }

        return true;
    }
}
