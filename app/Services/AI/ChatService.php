<?php

namespace App\Services\AI;

use App\Models\AiRequest;
use App\Models\User;
use App\Services\AI\Fetch\FetchedPage;
use App\Services\AI\Fetch\KimiUrlFetch;
use App\Services\AI\Search\KimiWebSearch;
use App\Services\AI\Search\SearchResult;
use App\Services\AI\Support\ExecutionTimeLimit;

/**
 * One place that runs an assistant request, for both the website and the API:
 * daily limit → (optional: read linked pages, web search) → build messages → call the provider → log usage.
 *
 * Usage logs never contain the request, the links, the search query, the pages/results or the reply text.
 */
class ChatService
{
    /** History messages (and characters each) used to write the search query: enough context, little cost. */
    private const QUERY_CONTEXT_MESSAGES = 4;

    private const QUERY_CONTEXT_CHARS = 500;

    /**
     * PHP time limit (seconds) while web content is gathered: query + search + links + answer
     * can take longer than XAMPP's default 120 s. Restored afterwards (ExecutionTimeLimit).
     */
    private const WEB_TIME_LIMIT = 300;

    public function __construct(
        private readonly AiManager $ai,
        private readonly KimiWebSearch $search,
        private readonly KimiUrlFetch $fetch,
        private readonly ExecutionTimeLimit $timeLimit,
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

    public function linkReadingAvailable(): bool
    {
        return $this->fetch->isAvailable();
    }

    public function imagesAvailable(): bool
    {
        return (bool) config('ai.images.enabled') && $this->ai->provider()->supportsImages();
    }

    /**
     * @param  list<array{role: string, content: string}>  $history
     * @return array{0: ChatResult, 1: int, 2: list<FetchedPage|SearchResult>} The reply, the requests left today and the web sources used.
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
        bool $readLinks = false,
        #[\SensitiveParameter] ?string $image = null,
    ): array {
        $remaining = $this->remainingToday($user);

        if ($remaining <= 0) {
            throw new DailyLimitReached($this->dailyLimit());
        }

        // Refused before any paid call; not counted, like a missing key.
        if ($image !== null && ! $this->imagesAvailable()) {
            throw new AiException(AiException::IMAGES_UNSUPPORTED);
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

        $links = $readLinks && $this->fetch->isAvailable() ? $this->fetch->linksIn($message) : [];
        $webContext = $webSearch || $links !== [];

        $run = function () use ($provider, $task, $message, $history, $image, $webSearch, $links, $webContext, &$sources, &$extraPromptTokens, &$extraCompletionTokens): ChatResult {
            // Checked before anything is fetched, so a disabled search never costs a page read.
            if ($webSearch && ! $this->search->isAvailable()) {
                throw new AiException(AiException::NOT_CONFIGURED);
            }

            $messages = [new ChatMessage('system', $task->systemPrompt(app()->getLocale(), $webContext))];
            [$pages, $unreadable] = $this->readLinks($links);
            $results = null;

            if ($webSearch) {
                $queryResult = $provider->chat($this->queryMessages($message, $history));
                $extraPromptTokens = (int) $queryResult->promptTokens;
                $extraCompletionTokens = (int) $queryResult->completionTokens;

                $results = $this->search->search($this->cleanQuery($queryResult->content, $message));
            }

            if ($webContext) {
                $sources = [...$pages, ...($results ?? [])];
                $messages[] = new ChatMessage('system', $this->contextPrompt($pages, $unreadable, $results));
            }

            foreach ($history as $item) {
                $messages[] = new ChatMessage($item['role'], $item['content']);
            }
            // The image goes with the latest message only; earlier images are not re-sent.
            $text = $message !== '' ? $message : 'The user sent this image without text. Describe it and point out anything notable.';
            $messages[] = new ChatMessage('user', $text, $image !== null ? [$image] : []);

            return $provider->chat($messages);
        };

        try {
            $result = $webContext ? $this->timeLimit->extendFor(self::WEB_TIME_LIMIT, $run) : $run();
        } catch (AiException $e) {
            // Not counted against the user when the server simply has no key yet.
            if (! in_array($e->reason, [AiException::NOT_CONFIGURED, AiException::IMAGES_UNSUPPORTED], true)) {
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
     * Reads each linked page. A link that is not public or cannot be read does not fail
     * the request: the model is told, so it can say so to the user.
     *
     * @param  list<string>  $links
     * @return array{0: list<FetchedPage>, 1: list<string>} Pages read, and links that could not be read.
     */
    private function readLinks(#[\SensitiveParameter] array $links): array
    {
        $pages = [];
        $unreadable = [];

        foreach ($links as $link) {
            if (! $this->fetch->isPublicUrl($link)) {
                $unreadable[] = $link;

                continue;
            }

            try {
                $pages[] = $this->fetch->fetch($link);
            } catch (AiException) {
                $unreadable[] = $link; // reason already logged (status only) by KimiUrlFetch
            }
        }

        return [$pages, $unreadable];
    }

    /**
     * Numbered pages and results for the model. All of it is untrusted web text: the
     * system prompt tells the model to use it as data only.
     *
     * @param  list<FetchedPage>  $pages
     * @param  list<string>  $unreadable
     * @param  list<SearchResult>|null  $results  null when no web search was asked for
     */
    private function contextPrompt(array $pages, array $unreadable, ?array $results): string
    {
        $today = now()->toDateString();
        $lines = ["Web content retrieved {$today}. Cite it as [n]:"];
        $number = 0;

        foreach ($pages as $page) {
            $number++;
            $cut = $page->truncated ? "\n[The page was cut here because it is long.]" : '';
            $lines[] = "[{$number}] Page the user linked: {$page->title}\nURL: {$page->url}\n{$page->content}{$cut}";
        }

        foreach ($unreadable as $link) {
            $lines[] = "This linked page could NOT be opened: {$link}. Tell the user you could not read it.";
        }

        if ($results === []) {
            $lines[] = 'Web search results: the search returned no results. Tell the user you could not find '
                .'current information online, then answer from your own knowledge and say it may be out of date.';
        }

        foreach ($results ?? [] as $result) {
            $number++;
            $date = $result->date !== '' ? " ({$result->date})" : '';
            $lines[] = "[{$number}] {$result->title} — {$result->siteName}{$date}\nURL: {$result->url}\n{$result->snippet}";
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
