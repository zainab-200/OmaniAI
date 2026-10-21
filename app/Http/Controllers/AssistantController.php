<?php

namespace App\Http\Controllers;

use App\Http\Requests\AssistantChatRequest;
use App\Models\AiRequest;
use App\Services\AI\AiException;
use App\Services\AI\AiManager;
use App\Services\AI\AssistantTask;
use App\Services\AI\ChatMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AssistantController extends Controller
{
    public function __construct(private readonly AiManager $ai) {}

    public function show(Request $request): Response
    {
        $limit = config('ai.daily_limit');

        return Inertia::render('assistant', [
            // Only a yes/no — the key itself never leaves the server.
            'configured' => $this->ai->provider()->isConfigured(),
            'dailyLimit' => $limit,
            'remainingToday' => max(0, $limit - AiRequest::countTodayFor($request->user())),
            'maxMessageChars' => config('ai.max_message_chars'),
            'maxHistoryMessages' => config('ai.max_history_messages'),
        ]);
    }

    public function chat(AssistantChatRequest $request): JsonResponse
    {
        $user = $request->user();
        $limit = config('ai.daily_limit');
        $usedToday = AiRequest::countTodayFor($user);

        if ($usedToday >= $limit) {
            return response()->json(['message' => __('ai.errors.daily_limit', ['limit' => $limit])], 429);
        }

        $task = AssistantTask::from($request->validated('task'));
        $provider = $this->ai->provider();

        $messages = [new ChatMessage('system', $task->systemPrompt(app()->getLocale()))];
        foreach ($request->validated('history', []) as $item) {
            $messages[] = new ChatMessage($item['role'], $item['content']);
        }
        $messages[] = new ChatMessage('user', $request->validated('message'));

        $log = [
            'user_id' => $user->id,
            'channel' => 'web',
            'task' => $task->value,
            'provider' => $provider->name(),
            'model' => $provider->model(),
        ];

        $startedAt = hrtime(true);

        try {
            $result = $provider->chat($messages);
        } catch (AiException $e) {
            // Not counted against the user when the server simply has no key yet.
            if ($e->reason !== AiException::NOT_CONFIGURED) {
                AiRequest::create($log + [
                    'status' => 'error',
                    'error_type' => $e->reason,
                    'latency_ms' => $this->elapsedMs($startedAt),
                ]);
            }

            return response()->json(['message' => $e->userMessage()], $e->httpStatus());
        }

        AiRequest::create($log + [
            'model' => $result->model,
            'status' => 'success',
            'prompt_tokens' => $result->promptTokens,
            'completion_tokens' => $result->completionTokens,
            'latency_ms' => $this->elapsedMs($startedAt),
        ]);

        return response()->json([
            'reply' => $result->content,
            'truncated' => $result->truncated(),
            'remainingToday' => max(0, $limit - $usedToday - 1),
        ]);
    }

    private function elapsedMs(int $startedAt): int
    {
        return (int) round((hrtime(true) - $startedAt) / 1_000_000);
    }
}
