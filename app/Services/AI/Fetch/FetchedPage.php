<?php

namespace App\Services\AI\Fetch;

/**
 * A web page the user linked, read through Kimi's URL Fetch. Its content is
 * untrusted: the model sees it as data only, and only title/url/site go back to the browser.
 */
final class FetchedPage
{
    public function __construct(
        public readonly string $url,
        public readonly string $title,
        public readonly string $siteName,
        public readonly string $content,
        public readonly bool $truncated,
    ) {}

    /**
     * @return array{title: string, url: string, site: string}
     */
    public function toSource(): array
    {
        return ['title' => $this->title, 'url' => $this->url, 'site' => $this->siteName];
    }
}
