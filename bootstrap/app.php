<?php

use App\Http\Middleware\EnsureApiUserIsActive;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\EnsureUserIsAdmin;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SetApiLocale;
use App\Http\Middleware\SetLocale;
use App\Support\ApiError;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\Exceptions\MissingAbilityException;
use Laravel\Sanctum\Http\Middleware\CheckAbilities;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->web(append: [
            SetLocale::class,
            EnsureUserIsActive::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->api(prepend: [
            SetApiLocale::class,
        ]);

        // Choose the language BEFORE rate limiting runs, so "too many requests" messages
        // are in the user's language (Laravel sorts throttle middleware early otherwise).
        $middleware->prependToPriorityList(before: ThrottleRequests::class, prepend: SetLocale::class);
        $middleware->prependToPriorityList(before: ThrottleRequests::class, prepend: SetApiLocale::class);

        $middleware->alias([
            'admin' => EnsureUserIsAdmin::class,
            'api.active' => EnsureApiUserIsActive::class,
            'abilities' => CheckAbilities::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Every /api/* error uses the same JSON shape: {"error": {"code", "message", "details"?}}.
        // Internal details (stack traces, SQL, provider messages) are never sent to API clients.
        $exceptions->render(function (Throwable $e, Request $request) {
            if (! $request->is('api/*')) {
                return null; // website keeps Laravel's normal error pages
            }

            // Unmatched routes (404/405) never run the API middleware, so pick the language here too.
            app()->setLocale($request->getPreferredLanguage(['en', 'ar']) ?? 'en');

            return match (true) {
                // Responses we built ourselves (e.g. the per-key rate-limit response) pass through unchanged.
                $e instanceof HttpResponseException => $e->getResponse(),
                $e instanceof AuthenticationException => ApiError::response('unauthenticated', __('api.errors.unauthenticated'), 401),
                // Sanctum's MissingAbilityException reaches us already converted to AccessDeniedHttpException.
                $e instanceof MissingAbilityException, $e instanceof AccessDeniedHttpException => ApiError::response('forbidden', __('api.errors.forbidden'), 403),
                $e instanceof ValidationException => ApiError::response('validation_failed', __('api.errors.validation_failed'), 422, $e->errors()),
                $e instanceof NotFoundHttpException => ApiError::response('not_found', __('api.errors.not_found'), 404),
                $e instanceof MethodNotAllowedHttpException => ApiError::response('method_not_allowed', __('api.errors.method_not_allowed'), 405, headers: $e->getHeaders()),
                $e instanceof ThrottleRequestsException => ApiError::response('rate_limited', __('api.errors.rate_limited'), 429, headers: $e->getHeaders()),
                $e instanceof HttpExceptionInterface => ApiError::response('http_error', __('api.errors.internal_error'), $e->getStatusCode(), headers: $e->getHeaders()),
                default => ApiError::response('internal_error', __('api.errors.internal_error'), 500),
            };
        });
    })->create();
