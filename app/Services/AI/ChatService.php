<?php

namespace App\Services\AI;

use App\Models\AiRequest;
use App\Models\User;
use App\Services\AI\Search\KimiWebSearch;
use App\Services\AI\Search\SearchResult;

/**
 * One place that runs an assistant request, for both the website and the API:
 * daily limit → (optional web search) → build messages → call the provider → log usage.
 *
 * Usage logs never contain the request, the search query, the results or the reply text.
 */
class ChatService
{
    /** History messages (and characters each) used to write the search query: enough context, little cost. */
    private const QUERY_CONTEXT_MESSAGES = 4;

    private const QUERY_CONTEXT_CHARS = 500;

    public function __construct(
        private readonly AiManager $ai,
        private readonly KimiWebSearch $search,
    ) {}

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

    public function webSearchAvailable(): bool
    {
        return $this->search->isAvailable();
    }

    /**
     * @param  list<array{role: string, content: string}>  $history
     * @return array{0: ChatResult, 1: int, 2: list<SearchResult>} The reply, the requests left today and the web sources used.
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
        bool $webSearch = false,
    ): array {
        $remaining = $this->remainingToday($user);

        if ($remaining <= 0) {
            throw new DailyLimitReached($this->dailyLimit());
        }

        $provider = $this->ai->provider();

        $log = [
            'user_id' => $user->id,
            'api_key_id' => $apiKeyId,
            'channel' => $channel,
            'task' => $task->value,
            'provider' => $provider->name(),
            'model' => $provider->model(),
        ];

        $startedAt = hrtime(true);
        $sources = [];
        $extraPromptTokens = 0;
        $extraCompletionTokens = 0;

        try {
            $messages = [new ChatMessage('system', $task->systemPrompt(app()->getLocale(), $webSearch))];

            if ($webSearch) {
                if (! $this->search->isAvailable()) {
                    throw new AiException(AiException::NOT_CONFIGURED);
                }

                $queryResult = $provider->chat($this->queryMessages($message, $history));
                $extraPromptTokens = (int) $queryResult->promptTokens;
                $extraCompletionTokens = (int) $queryResult->completionTokens;

                $sources = $this->search->search($this->cleanQuery($queryResult->content, $message));
                $messages[] = new ChatMessage('system', $this->sourcesPrompt($sources));
            }

            foreach ($history as $item) {
                $messages[] = new ChatMessage($item['role'], $item['content']);
            }
            $messages[] = new ChatMessage('user', $message);

            $result = $provider->chat($messages);
        } catch (AiException $e) {
            // Not counted against the user when the server simply has no key yet.
            if ($e->reason !== AiException::NOT_CONFIGURED) {
                AiRequest::create($log + [
                    'status' => 'error',
                    'error_type' => $e->reason,
                    'prompt_tokens' => $extraPromptTokens ?: null,
                    'completion_tokens' => $extraCompletionTokens ?: null,
                    'latency_ms' => $this->elapsedMs($startedAt),
                ]);
            }

            throw $e;
        }

        // A web search request is still ONE request; its tokens include the query-writing step.
        AiRequest::create($log + [
            'model' => $result->model,
            'status' => 'success',
            'prompt_tokens' => $this->sum($result->promptTokens, $extraPromptTokens),
            'completion_tokens' => $this->sum($result->completionTokens, $extraCompletionTokens),
            'latency_ms' => $this->elapsedMs($startedAt),
        ]);

        return [$result, $remaining - 1, $sources];
    }

    /**
     * Asks the model for a short ENGLISH search query: Kimi's search rejects Arabic
     * queries, and a focused query finds better results than the raw message.
     *
     * @param  list<array{role: string, content: string}>  $history
     * @return list<ChatMessage>
     */
    private function queryMessages(#[\SensitiveParameter] string $message, #[\SensitiveParameter] array $history): array
    {
        $messages = [new ChatMessage('system', 'You write web search queries. Read the conversation and write ONE short web search '
            .'query in English (at most 12 words) that would find up-to-date information to answer the user\'s latest message. '
            .'Translate names and terms to English where needed. Reply with the query text only: no quotes, no explanation.')];

        foreach (array_slice($history, -self::QUERY_CONTEXT_MESSAGES) as $item) {
            $messages[] = new ChatMessage($item['role'], mb_substr($item['content'], 0, self::QUERY_CONTEXT_CHARS));
        }
        $messages[] = new ChatMessage('user', mb_substr($message, 0, 2000));

        return $messages;
    }

    /** First line only, without quotes or a "Query:" label, at most 200 characters. */
    private function cleanQuery(#[\SensitiveParameter] string $reply, #[\SensitiveParameter] string $fallback): string
    {
        $line = trim(strtok(trim($reply), "\n") ?: '');
        $line = (string) preg_replace('/^(search\s+)?query\s*:\s*/i', '', $line);
        $line = trim($line, " \t\"'`“”‘’");

        return mb_substr($line !== '' ? $line : $fallback, 0, 200);
    }

    /**
     * Numbered results for the model. Snippets are untrusted web text: the system
     * prompt tells the model to use them as data only.
     *
     * @param  list<SearchResult>  $sources
     */
    private function sourcesPrompt(array $sources): string
    {
        $today = now()->toDateString();

        if ($sources === []) {
            return "Web search results (retrieved {$today}): the search returned no results. Tell the user you could not find "
                .'current information online, then answer from your own knowledge and say it may be out of date.';
        }

        $lines = ["Web search results (retrieved {$today}). Cite them as [n]:"];

        foreach ($sources as $index => $source) {
            $number = $index + 1;
            $date = $source->date !== '' ? " ({$source->date})" : '';
            $lines[] = "[{$number}] {$source->title} — {$source->siteName}{$date}\nURL: {$source->url}\n{$source->snippet}";
        }

        return implode("\n\n", $lines);
    }

    private function sum(?int $tokens, int $extra): ?int
    {
        return $tokens === null && $extra === 0 ? null : (int) $tokens + $extra;
    }

    private function elapsedMs(int $startedAt): int
    {
        return (int) round((hrtime(true) - $startedAt) / 1_000_000);
    }
}
