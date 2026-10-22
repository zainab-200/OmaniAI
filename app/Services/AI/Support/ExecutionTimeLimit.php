<?php

namespace App\Services\AI\Support;

use Closure;

/**
 * Temporarily raises PHP's max_execution_time around ONE slow call (e.g. a local
 * model generating a reply), then puts the previous limit back. php.ini and every
 * other request are untouched.
 *
 * Why: under `php artisan serve` (cli-server) XAMPP's php.ini sets 120 s, and on
 * Windows that limit counts real time — so a 180 s HTTP wait would be killed by a
 * fatal error instead of ending as a clean, logged timeout.
 *
 * Rules:
 * - 0 means "unlimited" (CLI, queue workers): left alone.
 * - If the current limit is already long enough: left alone.
 * - If set_time_limit() is disabled on the host: left alone (nothing else is possible).
 * - Note: set_time_limit() also restarts PHP's timer, so after restoring, the rest
 *   of the request gets up to the previous limit again. This only affects the time
 *   budget of this request.
 * - It cannot extend limits enforced outside PHP (php-fpm request_terminate_timeout,
 *   nginx fastcgi_read_timeout, proxies) — those must be configured on the server.
 */
final class ExecutionTimeLimit
{
    /**
     * @param  (Closure(): (string|false))|null  $read  for tests; defaults to ini_get('max_execution_time')
     * @param  (Closure(int): bool)|null  $write  for tests; defaults to set_time_limit()
     */
    public function __construct(
        private readonly ?Closure $read = null,
        private readonly ?Closure $write = null,
    ) {}

    /**
     * @template T
     *
     * @param  Closure(): T  $callback
     * @return T
     */
    public function extendFor(int $seconds, Closure $callback): mixed
    {
        $current = $this->current();

        if ($current === 0 || $current >= $seconds || ! $this->canChange()) {
            return $callback();
        }

        $this->set($seconds);

        try {
            return $callback();
        } finally {
            $this->set($current);
        }
    }

    private function current(): int
    {
        $value = $this->read ? ($this->read)() : ini_get('max_execution_time');

        return max(0, (int) $value);
    }

    private function canChange(): bool
    {
        if ($this->write) {
            return true;
        }

        $disabled = array_map('trim', explode(',', (string) ini_get('disable_functions')));

        return function_exists('set_time_limit') && ! in_array('set_time_limit', $disabled, true);
    }

    private function set(int $seconds): void
    {
        $this->write ? ($this->write)($seconds) : set_time_limit($seconds);
    }
}
