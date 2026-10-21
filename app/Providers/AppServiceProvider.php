<?php

namespace App\Providers;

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
    }
}
