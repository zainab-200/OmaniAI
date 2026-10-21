<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default AI provider
    |--------------------------------------------------------------------------
    |
    | Which entry of "providers" below is used. To add a provider later, add an
    | entry here and a matching class in app/Services/AI/Providers.
    |
    */

    'default' => env('AI_PROVIDER', 'kimi'),

    /*
    |--------------------------------------------------------------------------
    | Request limits (protect cost and abuse)
    |--------------------------------------------------------------------------
    */

    'max_message_chars' => 8000,
    'max_history_messages' => 20,
    'rate_limit_per_minute' => (int) env('AI_RATE_LIMIT_PER_MINUTE', 20),
    'daily_limit' => (int) env('AI_DAILY_LIMIT', 100), // per user, website + API combined
    'api_rate_limit_per_minute' => (int) env('AI_API_RATE_LIMIT_PER_MINUTE', 60), // per API key

    /*
    |--------------------------------------------------------------------------
    | Providers
    |--------------------------------------------------------------------------
    |
    | Secrets come ONLY from .env and never reach the browser.
    |
    */

    'providers' => [

        'kimi' => [
            'driver' => 'kimi',
            // International platform (platform.kimi.ai). China keys use https://api.moonshot.cn/v1.
            'base_url' => env('KIMI_BASE_URL', 'https://api.moonshot.ai/v1'),
            'api_key' => env('KIMI_API_KEY'),
            'model' => env('KIMI_MODEL', 'kimi-k2.6'),
            // Only sent to kimi-k2.6 models ("enabled" or "disabled"). Disabled = faster and cheaper.
            'thinking' => env('KIMI_THINKING', 'disabled'),
            // Hard cap on reply length (tokens). Clamped to 1..8192 in code.
            'max_completion_tokens' => (int) env('KIMI_MAX_COMPLETION_TOKENS', 1024),
            'timeout' => (int) env('KIMI_TIMEOUT', 60),
        ],

    ],

];
