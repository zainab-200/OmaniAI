<?php

namespace Tests\Unit;

use App\Services\AI\Support\ExecutionTimeLimit;
use PHPUnit\Framework\TestCase;
use RuntimeException;

class ExecutionTimeLimitTest extends TestCase
{
    /** @var list<int> */
    private array $writes = [];

    private function limit(string $current): ExecutionTimeLimit
    {
        $this->writes = [];

        return new ExecutionTimeLimit(
            read: fn () => $current,
            write: function (int $seconds) {
                $this->writes[] = $seconds;

                return true;
            },
        );
    }

    public function test_raises_the_limit_for_the_call_and_restores_it()
    {
        $result = $this->limit('120')->extendFor(195, fn () => 'reply');

        $this->assertSame('reply', $result);
        $this->assertSame([195, 120], $this->writes);
    }

    public function test_restores_the_limit_even_when_the_call_fails()
    {
        $limit = $this->limit('120');

        try {
            $limit->extendFor(195, fn () => throw new RuntimeException('connection failed'));
            $this->fail('The exception should propagate.');
        } catch (RuntimeException $e) {
            $this->assertSame('connection failed', $e->getMessage());
        }

        $this->assertSame([195, 120], $this->writes);
    }

    public function test_unlimited_is_left_alone()
    {
        $this->limit('0')->extendFor(195, fn () => null);

        $this->assertSame([], $this->writes);
    }

    public function test_a_long_enough_limit_is_left_alone()
    {
        $this->limit('300')->extendFor(195, fn () => null);
        $this->assertSame([], $this->writes);

        $this->limit('195')->extendFor(195, fn () => null);
        $this->assertSame([], $this->writes);
    }

    public function test_real_php_limit_is_raised_inside_and_restored_after()
    {
        $original = ini_get('max_execution_time');
        set_time_limit(120);

        try {
            $inside = (new ExecutionTimeLimit)->extendFor(195, fn () => ini_get('max_execution_time'));

            $this->assertSame('195', $inside);
            $this->assertSame('120', ini_get('max_execution_time'));
        } finally {
            set_time_limit((int) $original); // tests run unlimited (0)
        }
    }
}
