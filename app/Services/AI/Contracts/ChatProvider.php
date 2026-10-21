<?php

namespace App\Services\AI\Contracts;

use App\Services\AI\AiException;
use App\Services\AI\ChatMessage;
use App\Services\AI\ChatResult;

/**
 * Every AI provider (Kimi today; others later) implements this contract.
 */
interface ChatProvider
{
    /** Short provider id, e.g. "kimi". */
    public function name(): string;

    /** Model id that will be used, e.g. "kimi-k2.6". */
    public function model(): string;

    /** Whether the provider has the credentials it needs. */
    public function isConfigured(): bool;

    /**
     * @param  list<ChatMessage>  $messages
     *
     * @throws AiException
     */
    public function chat(#[\SensitiveParameter] array $messages): ChatResult;
}
