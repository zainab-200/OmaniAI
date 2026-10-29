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
    | Web search (website assistant only)
    |--------------------------------------------------------------------------
    |
    | Uses Kimi's search API with the Kimi key above (billed per successful
    | search). The model first writes a short English query, because Kimi's
    | content audit rejects Arabic queries. Queries and results are never logged.
    |
    */

    'web_search' => [
        'enabled' => (bool) env('AI_WEB_SEARCH', true),
        'results' => (int) env('AI_WEB_SEARCH_RESULTS', 5), // 1..20
        'timeout' => (int) env('AI_WEB_SEARCH_TIMEOUT', 20), // seconds, 1..60
    ],

    /*
    |--------------------------------------------------------------------------
    | Reading links (website assistant only)
    |--------------------------------------------------------------------------
    |
    | http(s) links in a message are read with Kimi's URL Fetch (Kimi key above,
    | billed per page read). Local/private addresses are refused. Long pages are
    | cut to max_chars. Links and page text are never logged.
    |
    */

    /*
    |--------------------------------------------------------------------------
    | Images (website assistant only)
    |--------------------------------------------------------------------------
    |
    | One image per message, sent to the provider with that message only and
    | never stored on the server or logged. Needs a provider with vision.
    |
    */

    'images' => [
        'enabled' => (bool) env('AI_IMAGES', true),
        'max_bytes' => (int) env('AI_IMAGE_MAX_BYTES', 5 * 1024 * 1024),
    ],

    'url_fetch' => [
        'enabled' => (bool) env('AI_URL_FETCH', true),
        'max_links' => (int) env('AI_URL_FETCH_MAX_LINKS', 2),
        'max_chars' => (int) env('AI_URL_FETCH_MAX_CHARS', 15000),
        'timeout' => (int) env('AI_URL_FETCH_TIMEOUT', 30), // seconds
    ],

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
            // kimi-k2.6 understands images. Set false if you switch to a text-only Kimi model.
            'vision' => (bool) env('KIMI_VISION', true),
        ],

        // Self-hosted open-weight model via Ollama (opt-in: set AI_PROVIDER=ollama).
        // Ollama has no authentication of its own — never expose it to the internet.
        // See docs/SELF_HOSTED_AI.md before pointing this at a remote server.
        'ollama' => [
            'driver' => 'ollama',
            'base_url' => env('OLLAMA_BASE_URL', 'http://127.0.0.1:11434'),
            // Optional Bearer token, only for a reverse proxy in front of a remote Ollama.
            'api_key' => env('OLLAMA_API_KEY'),
            'model' => env('OLLAMA_MODEL', 'qwen3:0.6b'),
            // false (default) / true; leave empty for models that do not support thinking.
            // env() returns a real boolean for "false"/"true"; OllamaProvider accepts both forms.
            'think' => env('OLLAMA_THINK', 'false'),
            // Hard cap on reply length (tokens). Clamped to 1..8192 in code. Lower = faster on CPU.
            'max_completion_tokens' => (int) env('OLLAMA_MAX_COMPLETION_TOKENS', 512),
            'num_ctx' => (int) env('OLLAMA_NUM_CTX', 4096),
            'keep_alive' => env('OLLAMA_KEEP_ALIVE', '5m'),
            // Local CPU inference is slow; allow longer than for a cloud API. PHP's own time
            // limit is raised to this + 15 s for the model call only (ExecutionTimeLimit).
            'timeout' => (int) env('OLLAMA_TIMEOUT', 180),
        ],

    ],

];
