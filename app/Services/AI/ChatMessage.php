<?php

namespace App\Services\AI;

/**
 * One message in a conversation sent to an AI provider.
 */
final class ChatMessage
{
    public function __construct(
        public readonly string $role, // system | user | assistant
        #[\SensitiveParameter] public readonly string $content,
    ) {}

    /**
     * @return array{role: string, content: string}
     */
    public function toArray(): array
    {
        return ['role' => $this->role, 'content' => $this->content];
    }
}
