<?php

namespace App\Services\AI;

/**
 * A provider-independent AI reply.
 */
final class ChatResult
{
    public function __construct(
        public readonly string $content,
        public readonly string $model,
        public readonly ?int $promptTokens = null,
        public readonly ?int $completionTokens = null,
        public readonly ?string $finishReason = null,
    ) {}

    /** True when the reply was cut off by the max reply length. */
    public function truncated(): bool
    {
        return $this->finishReason === 'length';
    }
}
