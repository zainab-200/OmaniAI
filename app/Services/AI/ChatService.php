<?php

namespace App\Services\AI;

use App\Models\AiRequest;
use App\Models\User;

/**
 * One place that runs an assistant request, for both the website and the API:
 * daily limit → build messages → call the provider → log usage.
 *
 * Usage logs never contain the request or the reply text.
 */
class ChatService
{
    public function __construct(private readonly AiManager $ai) {}

    public function dailyLimit(): int
    {
        return (int) config('ai.daily_limit');
    }

    /** Counts requests from every channel, so extra API keys never raise the limit. */
    public function remainingToday(User $user): int
    {
        return max(0, $this->dailyLimit() - AiRequest::countTodayFor($user));
    }

    public function isConfigured(): bool
    {
        return $this->ai->provider()->isConfigured();
    }

    /**
     * @param  list<array{role: string, content: string}>  $history
     * @return array{0: ChatResult, 1: int} The reply and the requests left today.
     *
     * @throws DailyLimitReached
     * @throws AiException
     */
    public function reply(
        User $user,
        AssistantTask $task,
        // SensitiveParameter: PHP hides these values in stack traces, so a crash can't leak them into the log.
        #[\SensitiveParameter] string $message,
        #[\SensitiveParameter] array $history,
        string $channel,
        ?int $apiKeyId = null,
    ): array {
        $remaining = $this->remainingToday($user);

        if ($remaining <= 0) {
            throw new DailyLimitReached($this->dailyLimit());
        }

        $provider = $this->ai->provider();

        $messages = [new ChatMessage('system', $task->systemPrompt(app()->getLocale()))];
        foreach ($history as $item) {
            $messages[] = new ChatMessage($item['role'], $item['content']);
        }
        $messages[] = new ChatMessage('user', $message);

        $log = [
            'user_id' => $user->id,
            'api_key_id' => $apiKeyId,
            'channel' => $channel,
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

            throw $e;
        }

        AiRequest::create($log + [
            'model' => $result->model,
            'status' => 'success',
            'prompt_tokens' => $result->promptTokens,
            'completion_tokens' => $result->completionTokens,
            'latency_ms' => $this->elapsedMs($startedAt),
        ]);

        return [$result, $remaining - 1];
    }

    private function elapsedMs(int $startedAt): int
    {
        return (int) round((hrtime(true) - $startedAt) / 1_000_000);
    }
}
