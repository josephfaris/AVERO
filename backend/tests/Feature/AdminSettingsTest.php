<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_settings_save_without_a_whatsapp_number_but_not_with_a_wrong_one(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => true]), ['admin']);
        Setting::setValue('whatsapp_number', '01012345678');
        $form = [
            'admin_order_email' => 'owner@example.com',
            'free_shipping_threshold' => 1500,
            'shipping_fee' => 60,
            'announcement_text' => 'Hello',
        ];

        // A form without the field leaves the saved number alone
        $this->putJson('/api/admin/settings', $form)->assertOk()->assertJsonPath('whatsapp_number', '01012345678');

        $this->putJson('/api/admin/settings', $form + ['whatsapp_number' => ''])
            ->assertOk()
            ->assertJsonPath('whatsapp_number', '')
            ->assertJsonPath('admin_order_email', 'owner@example.com');
        $this->getJson('/api/store/config')->assertOk()->assertJsonPath('whatsapp_number', '');

        foreach (['123', 'not a number'] as $wrong) {
            $this->putJson('/api/admin/settings', $form + ['whatsapp_number' => $wrong])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('whatsapp_number');
        }

        $this->putJson('/api/admin/settings', $form + ['whatsapp_number' => '+20 101 234 5678'])
            ->assertOk()
            ->assertJsonPath('whatsapp_number', '+20 101 234 5678');
    }
}
