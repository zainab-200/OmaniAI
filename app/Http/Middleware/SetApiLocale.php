<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

class SetApiLocale
{
    /**
     * API messages are English by default; "Accept-Language: ar" switches them to Arabic.
     */
    public function handle(Request $request, Closure $next): Response
    {
        App::setLocale($request->getPreferredLanguage(['en', 'ar']) ?? 'en');

        return $next($request);
    }
}
