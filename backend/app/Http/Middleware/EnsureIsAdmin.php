<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        // Admin routes need an admin account AND a token issued by the admin login.
        // Customer tokens (including Google sign-in) never unlock the admin panel.
        if (! $user || ! $user->is_admin || ! $user->tokenCan('admin')) {
            return response()->json([
                'message' => 'Unauthorized. Admin access is required.',
            ], 403);
        }

        return $next($request);
    }
}
