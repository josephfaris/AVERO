<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\PasswordResetMail;
use App\Models\CustomerAddress;
use App\Models\Order;
use App\Models\User;
use App\Services\GoogleTokenVerifier;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class CustomerAuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        // Emails are stored in lowercase, so compare in lowercase or a duplicate slips past the check
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::query()->create([
            'name' => trim($validated['name']),
            'email' => $validated['email'],
            'phone' => ! empty($validated['phone']) ? trim($validated['phone']) : null,
            'password' => Hash::make($validated['password']),
            'is_admin' => false,
        ]);

        $token = $user->createToken('avero-customer', ['customer'])->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $this->serializeUser($user),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', strtolower(trim($validated['email'])))->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        $token = $user->createToken('avero-customer', ['customer'])->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $this->serializeUser($user),
        ]);
    }

    public function googleAuth(Request $request, GoogleTokenVerifier $google): JsonResponse
    {
        $validated = $request->validate([
            'credential' => ['required', 'string', 'max:8192'],
            'mode' => ['nullable', 'string', 'in:login,register'],
        ]);

        $clientId = (string) config('services.google.client_id', '');
        if ($clientId === '') {
            return $this->googleError('google_unavailable', 'Google sign-in is not available right now.', 422);
        }

        try {
            $claims = $google->verify($validated['credential'], $clientId);
        } catch (Throwable $e) {
            report($e);

            return $this->googleError('google_unavailable', 'Google sign-in is not available right now.', 502);
        }

        if (! $claims) {
            return $this->googleError('google_invalid', 'We could not verify this Google account. Please try again.', 401);
        }

        $googleId = (string) $claims['sub'];
        $email = strtolower(trim((string) $claims['email']));
        $avatar = $this->googleAvatar($claims);

        $user = User::query()->where('google_id', $googleId)->first();
        if ($user) {
            if ($avatar && $user->avatar !== $avatar) {
                $user->update(['avatar' => $avatar]);
            }

            return $this->googleSignedIn($user);
        }

        $user = User::query()->where('email', $email)->first();
        if (! $user) {
            $user = new User;
            $user->forceFill([
                'name' => Str::limit(trim((string) ($claims['name'] ?? '')) ?: Str::before($email, '@'), 120, ''),
                'email' => $email,
                'google_id' => $googleId,
                'avatar' => $avatar,
                'email_verified_at' => now(),
                'password' => Hash::make(Str::random(32)),
                'is_admin' => false,
            ])->save();

            return $this->googleSignedIn($user, isNewUser: true);
        }

        // Google only vouches for who owns an address today when it hosts that address (Gmail or Workspace).
        // Admin accounts are never linked, so a Google account can't become a way into one.
        $googleHostsEmail = str_ends_with($email, '@gmail.com') || ! empty($claims['hd']);
        if ($user->is_admin || $user->google_id || ! $googleHostsEmail) {
            return $this->googleError(
                'google_use_password',
                'An account with this email already exists. Please sign in with your email and password.',
                409
            );
        }

        $updates = ['google_id' => $googleId, 'avatar' => $avatar ?? $user->avatar];
        if ($user->email_verified_at === null) {
            // Whoever made this account never proved they own the email, so their password and sessions
            // must stop working now that the real owner is here. "Forgot password" sets a new one.
            $updates['email_verified_at'] = now();
            $updates['password'] = Hash::make(Str::random(32));
            $user->tokens()->delete();
            DB::table('password_reset_tokens')->where('email', $email)->delete();
        }
        $user->forceFill($updates)->save();

        return $this->googleSignedIn($user);
    }

    private function googleSignedIn(User $user, bool $isNewUser = false): JsonResponse
    {
        return response()->json([
            'token' => $user->createToken('avero-customer', ['customer'])->plainTextToken,
            'user' => $this->serializeUser($user->fresh()),
            'is_new_user' => $isNewUser,
        ], $isNewUser ? 201 : 200);
    }

    private function googleError(string $code, string $message, int $status): JsonResponse
    {
        return response()->json(['code' => $code, 'message' => $message], $status);
    }

    private function googleAvatar(array $claims): ?string
    {
        $picture = (string) ($claims['picture'] ?? '');

        return str_starts_with($picture, 'https://') && strlen($picture) <= 500 ? $picture : null;
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::query()->where('email', $email)->first();

        $responsePayload = [
            'message' => 'If an account exists for that email, we have sent a password reset link.',
        ];

        if ($user) {
            $plainToken = Str::random(64);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $email],
                [
                    'token' => Hash::make($plainToken),
                    'created_at' => now(),
                ]
            );

            $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');
            $resetUrl = $frontendUrl.'/reset-password?token='.urlencode($plainToken).'&email='.urlencode($email);

            Mail::to($user->email)->queue(new PasswordResetMail($user, $resetUrl));

            if (app()->isLocal() && config('mail.default') === 'log') {
                $responsePayload['dev_reset_url'] = $resetUrl;
            }
        }

        return response()->json($responsePayload);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $email = strtolower(trim($validated['email']));
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (
            ! $record
            || ! $record->created_at
            || Carbon::parse($record->created_at)->addMinutes(60)->isPast()
            || ! Hash::check($validated['token'], $record->token)
        ) {
            return response()->json([
                'message' => 'This password reset link is invalid or has expired.',
            ], 422);
        }

        $user = User::query()->where('email', $email)->first();
        if (! $user) {
            return response()->json([
                'message' => 'This password reset link is invalid or has expired.',
            ], 422);
        }

        // Opening the emailed link also proves the customer owns this address
        $user->forceFill([
            'password' => Hash::make($validated['password']),
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();

        DB::table('password_reset_tokens')->where('email', $email)->delete();
        $user->tokens()->delete();

        return response()->json([
            'message' => 'Your password has been reset successfully. You can now sign in.',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logged out successfully.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->serializeUser($request->user()));
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'current_password' => ['nullable', 'string'],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ]);

        $updates = [
            'name' => trim($validated['name']),
            'phone' => ! empty($validated['phone']) ? trim($validated['phone']) : null,
        ];

        if (! empty($validated['password'])) {
            if (empty($validated['current_password']) || ! Hash::check($validated['current_password'], $user->password)) {
                throw ValidationException::withMessages([
                    'current_password' => ['Current password is incorrect.'],
                ]);
            }
            $updates['password'] = Hash::make($validated['password']);
        }

        $user->update($updates);

        return response()->json([
            'message' => 'Profile updated.',
            'user' => $this->serializeUser($user->fresh()),
        ]);
    }

    public function orders(Request $request): JsonResponse
    {
        $orders = Order::query()
            ->where('user_id', $request->user()->id)
            ->with('items')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(15);

        return response()->json($orders);
    }

    public function addresses(Request $request): JsonResponse
    {
        $addresses = CustomerAddress::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('is_default')
            ->orderByDesc('id')
            ->get();

        return response()->json($addresses);
    }

    public function storeAddress(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'label' => ['nullable', 'string', 'max:60'],
            'recipient_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'governorate' => ['required', 'string', 'max:80'],
            'address' => ['required', 'string', 'max:500'],
            'is_default' => ['nullable', 'boolean'],
        ]);

        $address = DB::transaction(function () use ($user, $validated, $request) {
            $hasAny = CustomerAddress::query()->where('user_id', $user->id)->exists();
            $makeDefault = $request->boolean('is_default') || ! $hasAny;

            if ($makeDefault) {
                CustomerAddress::query()->where('user_id', $user->id)->update(['is_default' => false]);
            }

            return CustomerAddress::query()->create([
                'user_id' => $user->id,
                'label' => trim((string) ($validated['label'] ?? 'Home')) ?: 'Home',
                'recipient_name' => trim($validated['recipient_name']),
                'phone' => trim($validated['phone']),
                'governorate' => trim($validated['governorate']),
                'address' => trim($validated['address']),
                'is_default' => $makeDefault,
            ]);
        });

        return response()->json($address, 201);
    }

    public function updateAddress(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $address = CustomerAddress::query()
            ->where('user_id', $user->id)
            ->findOrFail($id);

        $validated = $request->validate([
            'label' => ['nullable', 'string', 'max:60'],
            'recipient_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'governorate' => ['required', 'string', 'max:80'],
            'address' => ['required', 'string', 'max:500'],
            'is_default' => ['nullable', 'boolean'],
        ]);

        DB::transaction(function () use ($user, $address, $validated, $request) {
            $makeDefault = $request->boolean('is_default', $address->is_default);

            if ($makeDefault) {
                CustomerAddress::query()
                    ->where('user_id', $user->id)
                    ->where('id', '!=', $address->id)
                    ->update(['is_default' => false]);
            }

            $address->update([
                'label' => trim((string) ($validated['label'] ?? $address->label)) ?: 'Home',
                'recipient_name' => trim($validated['recipient_name']),
                'phone' => trim($validated['phone']),
                'governorate' => trim($validated['governorate']),
                'address' => trim($validated['address']),
                'is_default' => $makeDefault,
            ]);
        });

        return response()->json($address->fresh());
    }

    public function destroyAddress(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $address = CustomerAddress::query()
            ->where('user_id', $user->id)
            ->findOrFail($id);

        $wasDefault = $address->is_default;
        $address->delete();

        if ($wasDefault) {
            $replacement = CustomerAddress::query()
                ->where('user_id', $user->id)
                ->orderByDesc('id')
                ->first();
            $replacement?->update(['is_default' => true]);
        }

        return response()->json([
            'message' => 'Address removed.',
        ]);
    }

    private function serializeUser(User $user): array
    {
        $user->loadCount(['orders', 'addresses']);

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'avatar' => $user->avatar,
            'has_google' => ! empty($user->google_id),
            'is_admin' => $user->is_admin,
            'orders_count' => $user->orders_count,
            'addresses_count' => $user->addresses_count,
        ];
    }
}
