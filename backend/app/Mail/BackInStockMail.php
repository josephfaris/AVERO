<?php

namespace App\Mail;

use App\Models\RestockAlert;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class BackInStockMail extends Mailable
{
    public function __construct(public RestockAlert $alert, public string $productUrl)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Back in stock at Avero | متوفر تاني في Avero',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.back-in-stock',
            with: [
                'alert' => $this->alert,
                'product' => $this->alert->product,
                'productUrl' => $this->productUrl,
            ],
        );
    }
}
