<?php

namespace Tests\Feature;

use App\Models\User;
use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class GoogleSignInTest extends TestCase
{
    use RefreshDatabase;

    private const CLIENT_ID = 'test-client.apps.googleusercontent.com';

    private string $privateKey;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.google.client_id' => self::CLIENT_ID]);

        [$this->privateKey, $jwk] = $this->makeKey('google-key-1');
        Http::fake(['https://www.googleapis.com/oauth2/v3/certs' => Http::response(
            ['keys' => [$jwk]],
            200,
            ['Cache-Control' => 'public, max-age=3600']
        )]);
    }

    public function test_new_customer_signs_up_then_signs_in_again(): void
    {
        $this->signIn(['name' => 'Sara', 'picture' => 'https://example.com/sara.jpg'])
            ->assertCreated()
            ->assertJsonPath('is_new_user', true)
            ->assertJsonPath('user.email', 'sara@gmail.com')
            ->assertJsonPath('user.has_google', true)
            ->assertJsonPath('user.avatar', 'https://example.com/sara.jpg');

        $this->assertNotNull(User::query()->first()->email_verified_at);

        // The Google account stays the same customer even after its email changes
        $this->signIn(['email' => 'sara.new@gmail.com'])
            ->assertOk()
            ->assertJsonPath('is_new_user', false)
            ->assertJsonPath('user.email', 'sara@gmail.com');

        $this->assertSame(1, User::query()->count());
        Http::assertSentCount(1);
    }

    public function test_bad_tokens_are_refused(): void
    {
        $this->signIn(['aud' => 'another-site.apps.googleusercontent.com'])->assertUnauthorized();
        $this->signIn(['iss' => 'https://evil.example'])->assertUnauthorized();
        $this->signIn(['exp' => time() - 3600])->assertUnauthorized();
        $this->signIn(['exp' => null])->assertUnauthorized();
        $this->signIn(['email_verified' => false])->assertUnauthorized();

        // Signed by someone else, while naming Google's key
        [$otherKey] = $this->makeKey('google-key-1');
        $this->signIn([], $otherKey)->assertUnauthorized();

        foreach (['not-a-token', 'a.b.c', '...'] as $junk) {
            $this->postJson('/api/auth/google', ['credential' => $junk])
                ->assertUnauthorized()
                ->assertJsonPath('code', 'google_invalid');
        }

        $this->assertSame(0, User::query()->count());
    }

    public function test_linking_an_unproven_account_shuts_out_whoever_created_it(): void
    {
        $registered = $this->postJson('/api/auth/register', [
            'name' => 'Someone',
            'email' => 'Sara@Gmail.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertCreated();

        $this->signIn()->assertOk()->assertJsonPath('user.id', $registered->json('user.id'));

        $this->postJson('/api/auth/login', ['email' => 'sara@gmail.com', 'password' => 'password123'])
            ->assertUnauthorized();
        $this->withHeader('Authorization', 'Bearer '.$registered->json('token'))
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_linking_a_proven_account_keeps_its_password(): void
    {
        $this->makeUser('sara@gmail.com', ['email_verified_at' => now()]);

        $this->signIn()->assertOk()->assertJsonPath('user.has_google', true);

        $this->postJson('/api/auth/login', ['email' => 'sara@gmail.com', 'password' => 'password123'])->assertOk();
    }

    public function test_existing_accounts_that_google_cannot_vouch_for_are_not_linked(): void
    {
        $this->makeUser('sara@company.test', ['email_verified_at' => now()]);
        $this->signIn(['email' => 'sara@company.test'])
            ->assertConflict()
            ->assertJsonPath('code', 'google_use_password');

        // The same address on Google Workspace is safe
        $this->signIn(['email' => 'sara@company.test', 'hd' => 'company.test'])->assertOk();

        // Another Google account cannot take over a linked customer
        $this->signIn(['email' => 'sara@company.test', 'hd' => 'company.test', 'sub' => 'other'])->assertConflict();
    }

    public function test_google_never_opens_an_admin_account(): void
    {
        $admin = $this->makeUser('sara@gmail.com', ['is_admin' => true]);

        $this->signIn()->assertConflict();

        $this->assertNull($admin->fresh()->google_id);
        $this->postJson('/api/admin/login', ['email' => 'sara@gmail.com', 'password' => 'password123'])->assertOk();
    }

    private function makeUser(string $email, array $attributes = []): User
    {
        $user = new User;
        $user->forceFill([
            'name' => 'Sara',
            'email' => $email,
            'password' => Hash::make('password123'),
            ...$attributes,
        ])->save();

        return $user;
    }

    private function signIn(array $claims = [], ?string $key = null): TestResponse
    {
        $claims = array_filter([
            'iss' => 'https://accounts.google.com',
            'aud' => self::CLIENT_ID,
            'sub' => 'google-sara',
            'email' => 'sara@gmail.com',
            'email_verified' => true,
            'iat' => time(),
            'exp' => time() + 3600,
            ...$claims,
        ], fn ($value) => $value !== null);

        return $this->postJson('/api/auth/google', [
            'credential' => JWT::encode($claims, $key ?? $this->privateKey, 'RS256', 'google-key-1'),
        ]);
    }

    private function makeKey(string $id): array
    {
        $key = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        openssl_pkey_export($key, $private);
        $rsa = openssl_pkey_get_details($key)['rsa'];

        return [$private, [
            'kty' => 'RSA',
            'alg' => 'RS256',
            'use' => 'sig',
            'kid' => $id,
            'n' => JWT::urlsafeB64Encode($rsa['n']),
            'e' => JWT::urlsafeB64Encode($rsa['e']),
        ]];
    }
}
