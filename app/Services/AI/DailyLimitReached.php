<?php

namespace App\Services\AI;

use RuntimeException;

/**
 * The user has used all AI requests allowed today (shared by the website and the API).
 */
class DailyLimitReached extends RuntimeException
{
    public function __construct(public readonly int $limit)
    {
        parent::__construct("Daily AI limit of {$limit} reached.");
    }

    public function userMessage(): string
    {
        return __('ai.errors.daily_limit', ['limit' => $this->limit]);
    }
}
