<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ChatRequest;
use App\Services\AI\AiException;
use App\Services\AI\AssistantTask;
use App\Services\AI\ChatService;
use App\Services\AI\DailyLimitReached;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;

/**
 * POST /api/v1/ai/chat
 */
class ChatController extends Controller
{
    public function __invoke(ChatRequest $request, ChatService $chat): JsonResponse
    {
        $user = $request->user();

        try {
            [$result, $remaining] = $chat->reply(
                $user,
                AssistantTask::from($request->validated('task', 'chat')),
                $request->validated('message'),
                $request->validated('history', []),
                channel: 'api',
                apiKeyId: $user->currentAccessToken()->id,
            );
        } catch (DailyLimitReached $e) {
            return ApiError::response('daily_limit_reached', $e->userMessage(), 429, headers: [
                'Retry-After' => (string) now()->diffInSeconds(now()->addDay()->startOfDay()),
            ]);
        } catch (AiException $e) {
            $code = $e->reason === AiException::TIMEOUT ? 'ai_timeout' : 'ai_unavailable';

            return ApiError::response($code, $e->userMessage(), $e->httpStatus());
        }

        return response()->json([
            'data' => [
                'reply' => $result->content,
                'truncated' => $result->truncated(),
                'model' => $result->model,
            ],
            'usage' => [
                'prompt_tokens' => $result->promptTokens,
                'completion_tokens' => $result->completionTokens,
                'remaining_today' => $remaining,
            ],
        ]);
    }
}
