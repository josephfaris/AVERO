<?php

namespace App\Services;

use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

/**
 * Checks a Google Sign-In ID token on this server, using Google's published signing keys.
 */
class GoogleTokenVerifier
{
    private const KEYS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

    private const KEYS_CACHE_KEY = 'google:signin_keys';

    private const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

    /**
     * Returns the token's claims, or null when the token is not a valid sign-in for this store.
     *
     * @throws RuntimeException when Google's signing keys cannot be loaded
     */
    public function verify(string $idToken, string $clientId): ?array
    {
        $keyId = $this->keyId($idToken);
        if ($keyId === null) {
            return null;
        }

        $keys = $this->signingKeys();
        // Google rotates its keys, so look once more before refusing one we have not seen
        if (! $this->hasKey($keys, $keyId) && Cache::add('google:signin_keys_refreshed', true, 60)) {
            $keys = $this->signingKeys(refresh: true);
        }
        if (! $this->hasKey($keys, $keyId)) {
            return null;
        }

        try {
            JWT::$leeway = 60;
            $claims = (array) JWT::decode($idToken, JWK::parseKeySet($keys, 'RS256'));
        } catch (Throwable) {
            return null;
        }

        // The library only checks the expiry when the claim is present
        $valid = isset($claims['exp'])
            && ($claims['aud'] ?? null) === $clientId
            && in_array($claims['iss'] ?? null, self::ISSUERS, true)
            && ! empty($claims['sub'])
            && ! empty($claims['email'])
            && filter_var($claims['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN);

        return $valid ? $claims : null;
    }

    private function keyId(string $idToken): ?string
    {
        $header = json_decode(JWT::urlsafeB64Decode(explode('.', $idToken)[0]), true);
        $keyId = is_array($header) ? ($header['kid'] ?? null) : null;

        return is_string($keyId) && $keyId !== '' ? $keyId : null;
    }

    private function hasKey(array $keys, string $keyId): bool
    {
        return in_array($keyId, array_column($keys['keys'], 'kid'), true);
    }

    private function signingKeys(bool $refresh = false): array
    {
        $cached = $refresh ? null : Cache::get(self::KEYS_CACHE_KEY);
        if ($cached) {
            return $cached;
        }

        $response = Http::timeout(10)->get(self::KEYS_URL);
        $keys = $response->json();
        if (! $response->ok() || empty($keys['keys'])) {
            throw new RuntimeException('Could not load Google signing keys.');
        }

        preg_match('/max-age=(\d+)/', $response->header('Cache-Control'), $match);
        Cache::put(self::KEYS_CACHE_KEY, $keys, max(300, (int) ($match[1] ?? 3600)));

        return $keys;
    }
}
