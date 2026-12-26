<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CouponBarTest extends TestCase
{
    use RefreshDatabase;

    private function barCodes(): array
    {
        return collect($this->getJson('/api/home')->assertOk()->json('config.promo_coupons'))->pluck('code')->all();
    }

    public function test_coupon_shows_and_leaves_the_bar_without_waiting_for_the_cache(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => true]), ['admin']);
        $this->assertSame([], $this->barCodes());

        $form = ['code' => 'ship50', 'type' => 'fixed', 'value' => 50, 'min_order_amount' => 500];
        $id = $this->postJson('/api/admin/coupons', $form)->assertCreated()->json('id');
        $this->assertSame(['SHIP50'], $this->barCodes());

        $this->putJson("/api/admin/coupons/{$id}", $form + ['is_active' => false])->assertOk();
        $this->assertSame([], $this->barCodes());

        $this->putJson("/api/admin/coupons/{$id}", $form + ['is_active' => true])->assertOk();
        $this->assertSame(['SHIP50'], $this->barCodes());

        $this->deleteJson("/api/admin/coupons/{$id}")->assertOk();
        $this->assertSame([], $this->barCodes());
    }

    public function test_unusable_coupons_stay_out_of_the_bar(): void
    {
        $base = ['type' => 'percentage', 'value' => 10, 'is_active' => true];
        Coupon::query()->create($base + ['code' => 'EXPIRED', 'expires_at' => now()->subHour()]);
        Coupon::query()->create($base + ['code' => 'LATER', 'starts_at' => now()->addDay()]);
        Coupon::query()->create($base + ['code' => 'USEDUP', 'usage_limit' => 2, 'used_count' => 2]);
        Coupon::query()->create($base + ['code' => 'GOOD', 'usage_limit' => 2, 'used_count' => 1]);

        $this->assertSame(['GOOD'], $this->barCodes());
    }

    public function test_expiry_date_lasts_until_the_end_of_that_day_in_egypt(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => true]), ['admin']);
        $today = now('Africa/Cairo')->toDateString();
        $this->postJson('/api/admin/coupons', [
            'code' => 'TODAY', 'type' => 'fixed', 'value' => 20, 'expires_at' => $today,
        ])->assertCreated();

        $this->assertSame(['TODAY'], $this->barCodes());
        $this->assertStringStartsWith($today, Coupon::query()->first()->expires_at->toJSON());
    }
}
