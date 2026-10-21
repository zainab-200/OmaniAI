<?php

namespace App\Http\Middleware;

use App\Support\ApiError;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureApiUserIsActive
{
    /**
     * API keys stop working while the owner is suspended or has no verified email.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && ($user->isSuspended() || ! $user->hasVerifiedEmail())) {
            return ApiError::response('account_inactive', __('api.errors.account_inactive'), 403);
        }

        return $next($request);
    }
}
