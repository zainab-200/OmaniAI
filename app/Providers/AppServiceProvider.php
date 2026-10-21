<?php

namespace App\Providers;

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
        //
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
    }
}
