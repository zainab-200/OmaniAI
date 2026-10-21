<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\AI\ChatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET /api/v1/usage — today's usage for the key's owner (shared with the website).
 */
class UsageController extends Controller
{
    public function __invoke(Request $request, ChatService $chat): JsonResponse
    {
        $limit = $chat->dailyLimit();
        $remaining = $chat->remainingToday($request->user());

        return response()->json([
            'data' => [
                'daily_limit' => $limit,
                'used_today' => $limit - $remaining,
                'remaining_today' => $remaining,
                'resets_at' => now()->addDay()->startOfDay()->toIso8601String(),
                'rate_limit_per_minute' => (int) config('ai.api_rate_limit_per_minute'),
            ],
        ]);
    }
}
