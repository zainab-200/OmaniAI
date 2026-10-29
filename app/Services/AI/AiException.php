<?php

namespace App\Services\AI;

use RuntimeException;

/**
 * A provider failure, reduced to a safe "reason". The provider's own error text
 * is never shown to users (it may contain internal details).
 */
class AiException extends RuntimeException
{
    public const NOT_CONFIGURED = 'not_configured';

    public const AUTH = 'auth';

    public const RATE_LIMITED = 'rate_limited';

    public const TIMEOUT = 'timeout';

    public const UNAVAILABLE = 'unavailable';

    public const BAD_REQUEST = 'bad_request';

    public const EMPTY_REPLY = 'empty_reply';

    /** The search provider's content audit refused the query. */
    public const SEARCH_BLOCKED = 'search_blocked';

    public const SEARCH_UNAVAILABLE = 'search_unavailable';

    /** Kimi's risk control refused to open a linked page. */
    public const FETCH_BLOCKED = 'fetch_blocked';

    /** Images are turned off, or the current model cannot read them. */
    public const IMAGES_UNSUPPORTED = 'images_unsupported';

    public function __construct(public readonly string $reason, string $logMessage = '')
    {
        parent::__construct($logMessage ?: $reason);
    }

    /** Translated message that is safe to show to the user. */
    public function userMessage(): string
    {
        return __("ai.errors.{$this->reason}");
    }

    /** HTTP status OmaniAI returns to its own client for this failure. */
    public function httpStatus(): int
    {
        return match ($this->reason) {
            self::TIMEOUT => 504,
            self::SEARCH_BLOCKED, self::IMAGES_UNSUPPORTED => 422,
            self::NOT_CONFIGURED, self::AUTH, self::RATE_LIMITED => 503,
            default => 502,
        };
    }
}
