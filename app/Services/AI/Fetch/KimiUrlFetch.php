<?php

namespace App\Services\AI\Fetch;

use App\Services\AI\AiException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Reads web pages the user links, through Kimi's URL Fetch API (same Kimi key).
 *
 * Docs: https://platform.kimi.ai/docs/api/tools-fetch
 * - POST {base_url}/tools/fetch with {"url": "..."} returns {url, title, markdown}.
 * - Billed only for a 200 reply with non-blank markdown.
 * - 403 + error.type "security_risk" when Kimi's risk control blocks the URL;
 *   404 "markdown_not_found" when the page has no readable text.
 *
 * Kimi's servers open the page, not ours. Links to private or local addresses are
 * still refused here, so internal URLs are never sent to a third party.
 */
class KimiUrlFetch
{
    public function isAvailable(): bool
    {
        return (bool) config('ai.url_fetch.enabled') && filled(config('ai.providers.kimi.api_key'));
    }

    /**
     * Up to "max_links" distinct http(s) links from a message, in order.
     *
     * @return list<string>
     */
    public function linksIn(#[\SensitiveParameter] string $text): array
    {
        preg_match_all('~https?://[^\s<>"\'`]+~iu', $text, $matches);

        $links = [];
        foreach ($matches[0] as $link) {
            // Punctuation that ends a sentence is not part of the link.
            $link = rtrim($link, '.,;:!?)]}»،؛؟');
            if (! in_array($link, $links, true)) {
                $links[] = $link;
            }
        }

        return array_slice($links, 0, max(1, (int) config('ai.url_fetch.max_links')));
    }

    /** Only public http(s) hosts: no localhost, private/reserved IPs or internal names. */
    public function isPublicUrl(string $url): bool
    {
        $parts = parse_url($url);
        $scheme = strtolower($parts['scheme'] ?? '');
        $host = strtolower(trim($parts['host'] ?? '', '[]'));

        if (! in_array($scheme, ['http', 'https'], true) || $host === '' || isset($parts['user']) || isset($parts['pass'])) {
            return false;
        }

        if (filter_var($host, FILTER_VALIDATE_IP)) {
            return (bool) filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE);
        }

        if ($host === 'localhost' || ! str_contains($host, '.')) {
            return false;
        }

        foreach (['.localhost', '.local', '.internal', '.lan', '.home', '.test', '.example', '.invalid', '.onion'] as $suffix) {
            if (str_ends_with($host, $suffix)) {
                return false;
            }
        }

        return true;
    }

    /**
     * @throws AiException with a reason that is logged (status only) by this class.
     */
    public function fetch(#[\SensitiveParameter] string $url): FetchedPage
    {
        if (! $this->isAvailable()) {
            throw new AiException(AiException::NOT_CONFIGURED);
        }

        try {
            $response = Http::baseUrl(rtrim((string) config('ai.providers.kimi.base_url'), '/'))
                ->withToken(config('ai.providers.kimi.api_key'))
                ->acceptJson()
                ->timeout(max(5, (int) config('ai.url_fetch.timeout')))
                ->post('/tools/fetch', ['url' => $url]);
        } catch (ConnectionException $e) {
            $reason = str_contains(strtolower($e->getMessage()), 'timed out') ? AiException::TIMEOUT : AiException::UNAVAILABLE;
            $this->logFailure($reason, null);

            throw new AiException($reason, 'Kimi fetch connection failed');
        }

        if ($response->failed()) {
            $reason = match (true) {
                $response->status() === 403 && $response->json('error.type') === 'security_risk' => AiException::FETCH_BLOCKED,
                in_array($response->status(), [401, 403], true) => AiException::AUTH,
                $response->status() === 429 => AiException::RATE_LIMITED,
                $response->status() === 504 => AiException::TIMEOUT,
                default => AiException::UNAVAILABLE,
            };
            $this->logFailure($reason, $response);

            throw new AiException($reason, "Kimi fetch HTTP {$response->status()}");
        }

        [$content, $truncated] = $this->clean((string) $response->json('markdown', ''));

        if ($content === '') {
            $this->logFailure(AiException::EMPTY_REPLY, $response);

            throw new AiException(AiException::EMPTY_REPLY);
        }

        $host = (string) parse_url($url, PHP_URL_HOST);
        $title = trim((string) preg_replace('/[\p{Cc}\s]+/u', ' ', (string) $response->json('title', '')));

        return new FetchedPage(
            url: $url,
            title: mb_substr($title !== '' ? $title : $host, 0, 200),
            siteName: mb_substr($host, 0, 100),
            content: $content,
            truncated: $truncated,
        );
    }

    /**
     * Drops image placeholders and extra blank lines, then cuts long pages so a
     * single link can't make a request huge (cost and context window).
     *
     * @return array{0: string, 1: bool}
     */
    private function clean(string $markdown): array
    {
        $text = (string) preg_replace('/!\[[^\]]*\]\([^)]*\)/u', '', $markdown);
        $text = str_replace(["\r\n", "\r"], "\n", $text);
        $text = (string) preg_replace('/[^\P{Cc}\n\t]/u', '', $text); // control characters except newline and tab
        $text = trim((string) preg_replace("/\n{3,}/", "\n\n", $text));

        $max = max(1000, (int) config('ai.url_fetch.max_chars'));

        return mb_strlen($text) > $max ? [mb_substr($text, 0, $max), true] : [$text, false];
    }

    /** Status and Kimi's error type only — never the link, the page or the key. */
    private function logFailure(string $reason, ?Response $response): void
    {
        Log::warning('ai.fetch.failed', [
            'reason' => $reason,
            'status' => $response?->status(),
            'error_type' => $response?->json('error.type'),
        ]);
    }
}
