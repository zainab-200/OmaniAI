<?php

namespace App\Providers;

use App\Support\ApiError;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Privacy safety net: keep function arguments (user text, keys) out of every stack
        // trace that Laravel writes to the log. AI-related functions additionally mark their
        // inputs with #[\SensitiveParameter], so they stay hidden even if this setting is off.
        ini_set('zend.exception_ignore_args', '1');
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Used by registration, password reset and password change.
        Password::defaults(function () {
            $rule = Password::min(8)->letters()->numbers()->max(255);

            // In production also reject passwords found in known data breaches
            // (HaveIBeenPwned k-anonymity: only a 5-character hash prefix is sent).
            return $this->app->isProduction() ? $rule->uncompromised() : $rule;
        });

        // Text assistant: requests per minute, per user (the daily limit is checked in the controller).
        RateLimiter::for('assistant', function (Request $request) {
            return Limit::perMinute(config('ai.rate_limit_per_minute'))
                ->by('assistant:'.($request->user()?->id ?: $request->ip()))
                ->response(fn () => response()->json(['message' => __('ai.errors.too_fast')], 429));
        });

        // Registration: per IP, 5 per minute and 20 per hour (every attempt counts, valid or not).
        // Stops mass account creation and verification-email flooding.
        RateLimiter::for('register', function (Request $request) {
            $tooMany = function (Request $request, array $headers) {
                $minutes = max(1, (int) ceil(((int) ($headers['Retry-After'] ?? 60)) / 60));
                $message = __('auth.register_throttle', ['minutes' => $minutes]);

                return $request->expectsJson()
                    ? response()->json(['message' => $message, 'errors' => ['email' => [$message]]], 429, $headers)
                    : back()->withInput($request->except('password', 'password_confirmation'))->withErrors(['email' => $message]);
            };

            return [
                Limit::perMinute(5)->by('register-minute:'.$request->ip())->response($tooMany),
                Limit::perHour(20)->by('register-hour:'.$request->ip())->response($tooMany),
            ];
        });

        // Public API: requests per minute, per API key.
        RateLimiter::for('api-key', function (Request $request) {
            $key = $request->user()?->currentAccessToken()?->id ?? $request->ip();

            return Limit::perMinute(config('ai.api_rate_limit_per_minute'))
                ->by('api-key:'.$key)
                ->response(fn (Request $request, array $headers) => ApiError::response(
                    'rate_limited', __('api.errors.rate_limited'), 429, headers: $headers,
                ));
        });
    }
}
