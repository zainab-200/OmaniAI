<?php

namespace App\Services\AI;

/**
 * One message in a conversation sent to an AI provider.
 */
final class ChatMessage
{
    /**
     * @param  list<string>  $images  base64 data URLs (data:image/...;base64,...), only for providers that support images
     */
    public function __construct(
        public readonly string $role, // system | user | assistant
        #[\SensitiveParameter] public readonly string $content,
        #[\SensitiveParameter] public readonly array $images = [],
    ) {}

    /**
     * Plain text, or the OpenAI-style content array (text + image_url parts) when the
     * message carries images, as Kimi's vision models expect.
     *
     * @return array{role: string, content: string|list<array<string, mixed>>}
     */
    public function toArray(): array
    {
        if ($this->images === []) {
            return ['role' => $this->role, 'content' => $this->content];
        }

        $parts = array_map(fn (string $url) => ['type' => 'image_url', 'image_url' => ['url' => $url]], $this->images);
        $parts[] = ['type' => 'text', 'text' => $this->content];

        return ['role' => $this->role, 'content' => $parts];
    }
}
