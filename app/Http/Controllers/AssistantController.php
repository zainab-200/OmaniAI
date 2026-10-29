<?php

namespace App\Http\Controllers;

use App\Http\Requests\AssistantChatRequest;
use App\Services\AI\AiException;
use App\Services\AI\AssistantTask;
use App\Services\AI\ChatService;
use App\Services\AI\DailyLimitReached;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AssistantController extends Controller
{
    public function __construct(private readonly ChatService $chat) {}

    public function show(Request $request): Response
    {
        return Inertia::render('assistant', [
            // Only a yes/no — the key itself never leaves the server.
            'configured' => $this->chat->isConfigured(),
            'dailyLimit' => $this->chat->dailyLimit(),
            'remainingToday' => $this->chat->remainingToday($request->user()),
            'maxMessageChars' => config('ai.max_message_chars'),
            'maxHistoryMessages' => config('ai.max_history_messages'),
            'webSearchAvailable' => $this->chat->webSearchAvailable(),
            'linkReadingAvailable' => $this->chat->linkReadingAvailable(),
            'imagesAvailable' => $this->chat->imagesAvailable(),
            'maxImageBytes' => (int) config('ai.images.max_bytes'),
        ]);
    }

    public function chat(AssistantChatRequest $request): JsonResponse
    {
        try {
            [$result, $remaining, $sources] = $this->chat->reply(
                $request->user(),
                AssistantTask::from($request->validated('task')),
                (string) $request->validated('message'),
                $request->validated('history', []),
                channel: 'web',
                webSearch: $request->boolean('web_search'),
                readLinks: true,
                image: $request->validated('image'),
            );
        } catch (DailyLimitReached $e) {
            return response()->json(['message' => $e->userMessage()], 429);
        } catch (AiException $e) {
            return response()->json(['message' => $e->userMessage()], $e->httpStatus());
        }

        return response()->json([
            'reply' => $result->content,
            'truncated' => $result->truncated(),
            'remainingToday' => $remaining,
            // Only title, link and site name of each source go to the browser.
            'sources' => array_map(fn ($source) => $source->toSource(), $sources),
        ]);
    }
}
