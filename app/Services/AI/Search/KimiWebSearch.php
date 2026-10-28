<?php

namespace App\Services\AI\Search;

use App\Services\AI\AiException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Web search through Kimi's search API, using the same Kimi key as the chat provider.
 *
 * Docs: https://platform.kimi.ai/docs/api/tools-search
 * - POST {base_url}/tools/search with text_query, limit (1–20) and timeout_seconds (1–60).
 * - Billed only for a 200 reply with non-empty search_results.
 * - Kimi's content audit rejects some queries (verified: Arabic queries) with
 *   403 + error.type "security_risk", so ChatService always searches with a short
 *   English query written by the model.
 */
class KimiWebSearch
{
    private const MAX_SNIPPET_CHARS = 600;

    public function isAvailable(): bool
    {
        return (bool) config('ai.web_search.enabled') && filled(config('ai.providers.kimi.api_key'));
    }

    /**
     * @return list<SearchResult>
     *
     * @throws AiException
     */
    public function search(#[\SensitiveParameter] string $query): array
    {
        if (! $this->isAvailable()) {
            throw new AiException(AiException::NOT_CONFIGURED);
        }

        $timeout = max(1, min((int) config('ai.web_search.timeout'), 60));

        try {
            $response = Http::baseUrl(rtrim((string) config('ai.providers.kimi.base_url'), '/'))
                ->withToken(config('ai.providers.kimi.api_key'))
                ->acceptJson()
                ->timeout($timeout + 5)
                ->post('/tools/search', [
                    'text_query' => $query,
                    'limit' => max(1, min((int) config('ai.web_search.results'), 20)),
                    'timeout_seconds' => $timeout,
                ]);
        } catch (ConnectionException $e) {
            $reason = str_contains(strtolower($e->getMessage()), 'timed out') ? AiException::TIMEOUT : AiException::SEARCH_UNAVAILABLE;
            $this->logFailure($reason, null);

            throw new AiException($reason, 'Kimi search connection failed');
        }

        if ($response->failed()) {
            $reason = match (true) {
                $response->status() === 403 && $response->json('error.type') === 'security_risk' => AiException::SEARCH_BLOCKED,
                in_array($response->status(), [401, 403], true) => AiException::AUTH,
                $response->status() === 429 => AiException::RATE_LIMITED,
                $response->status() === 504 => AiException::TIMEOUT,
                default => AiException::SEARCH_UNAVAILABLE,
            };
            $this->logFailure($reason, $response);

            throw new AiException($reason, "Kimi search HTTP {$response->status()}");
        }

        $results = [];

        foreach ((array) $response->json('search_results', []) as $item) {
            $url = trim((string) ($item['url'] ?? ''));

            // Only plain web links ever reach the model or the browser.
            if (! in_array(strtolower((string) parse_url($url, PHP_URL_SCHEME)), ['http', 'https'], true)) {
                continue;
            }

            $site = $this->clean($item['site_name'] ?? '') ?: (string) parse_url($url, PHP_URL_HOST);

            $results[] = new SearchResult(
                title: mb_substr($this->clean($item['title'] ?? '') ?: $site, 0, 200),
                url: $url,
                siteName: mb_substr($site, 0, 100),
                snippet: mb_substr($this->clean($item['snippet'] ?? ''), 0, self::MAX_SNIPPET_CHARS),
                date: mb_substr($this->clean($item['date'] ?? ''), 0, 40),
            );
        }

        return $results;
    }

    /** One line of plain text: control characters and runs of whitespace removed. */
    private function clean(mixed $value): string
    {
        return trim((string) preg_replace('/[\p{Cc}\s]+/u', ' ', (string) $value));
    }

    /** Status and Kimi's error type only — never the query, the results or the key. */
    private function logFailure(string $reason, ?Response $response): void
    {
        Log::warning('ai.search.failed', [
            'reason' => $reason,
            'status' => $response?->status(),
            'error_type' => $response?->json('error.type'),
        ]);
    }
}
