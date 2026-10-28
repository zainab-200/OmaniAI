<?php

namespace App\Services\AI\Search;

/**
 * One web search hit. Its text is untrusted web content: it is shown to the model
 * as data only, and only title/url/site go back to the browser.
 */
final class SearchResult
{
    public function __construct(
        public readonly string $title,
        public readonly string $url,
        public readonly string $siteName,
        public readonly string $snippet,
        public readonly string $date,
    ) {}

    /**
     * @return array{title: string, url: string, site: string}
     */
    public function toSource(): array
    {
        return ['title' => $this->title, 'url' => $this->url, 'site' => $this->siteName];
    }
}
