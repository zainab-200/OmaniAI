<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AI\ChatService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Developer page: integration guide built from the REAL configuration, so the
 * documented limits and URLs can never drift from what the API enforces.
 * It never exposes any key (examples use the YOUR_API_KEY placeholder).
 */
class DeveloperController extends Controller
{
    public function __invoke(Request $request, ChatService $chat): Response
    {
        $user = $request->user();
        $baseUrl = url('/api/v1');
        $host = parse_url($baseUrl, PHP_URL_HOST);

        return Inertia::render('developers', [
            'baseUrl' => $baseUrl,
            // True while OmaniAI runs only on this computer (not deployed yet).
            'isLocal' => in_array($host, ['127.0.0.1', 'localhost', '::1'], true) || str_ends_with((string) $host, '.test'),
            'aiConfigured' => $chat->isConfigured(),
            'limits' => [
                'perMinute' => (int) config('ai.api_rate_limit_per_minute'),
                'daily' => $chat->dailyLimit(),
                'maxMessageChars' => (int) config('ai.max_message_chars'),
                'maxHistoryMessages' => (int) config('ai.max_history_messages'),
                'maxReplyTokens' => (int) config('ai.providers.'.config('ai.default').'.max_completion_tokens'),
                'maxKeys' => User::MAX_API_KEYS,
            ],
            'usage' => [
                'remainingToday' => $chat->remainingToday($user),
                'keyCount' => $user->tokens()->count(),
            ],
        ]);
    }
}
