<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Http;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Tests must never call a real AI provider (cost + flaky): any HTTP request
        // that is not faked with Http::fake() fails the test immediately.
        Http::preventStrayRequests();

        // Tests must not depend on the developer's .env (e.g. a local KIMI_BASE_URL).
        config(['ai.providers.kimi.base_url' => 'https://api.moonshot.ai/v1']);
    }
}
