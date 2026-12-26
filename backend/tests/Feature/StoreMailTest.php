<?php

namespace Tests\Feature;

use App\Mail\PasswordResetMail;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class StoreMailTest extends TestCase
{
    public function test_mail_is_sent_to_customers_but_never_to_the_sample_addresses(): void
    {
        // Same path as a live mail service, without a network connection
        config([
            'mail.default' => 'live',
            'mail.mailers.live' => ['transport' => 'array'],
            'mail.reply_to.address' => 'owner@example.com',
        ]);

        foreach (['admin@avero.com', 'support@avero.store', 'customer@gmail.com'] as $email) {
            $user = new User(['name' => 'Sara', 'email' => $email]);
            Mail::to($email)->sendNow(new PasswordResetMail($user, 'https://avero-eg.com/reset-password'));
        }

        $sent = Mail::mailer('live')->getSymfonyTransport()->messages();
        $this->assertCount(1, $sent);

        $message = $sent->first()->getOriginalMessage();
        $this->assertSame('customer@gmail.com', $message->getTo()[0]->getAddress());
        $this->assertSame('orders@avero-eg.com', $message->getFrom()[0]->getAddress());
        $this->assertSame('owner@example.com', $message->getReplyTo()[0]->getAddress());
    }
}
