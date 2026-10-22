<?php

namespace Tests\Feature;

use App\Models\AiRequest;
use App\Models\User;
use App\Services\AI\AiManager;
use App\Services\AI\Providers\KimiProvider;
use App\Services\AI\Providers\OllamaProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Self-hosted provider (Ollama). Fully isolated: every request is faked with
 * Http::fake() against a fake host, so no Ollama server or model is needed.
 */
class OllamaProviderTest extends TestCase
{
    use RefreshDatabase;

    private const HOST = 'http://ollama.test:11434';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'ai.default' => 'ollama',
            'ai.providers.ollama' => [
                'driver' => 'ollama',
                'base_url' => self::HOST,
                'api_key' => null,
                'model' => 'qwen3:0.6b',
                'think' => 'false',
                'max_completion_tokens' => 512,
                'num_ctx' => 4096,
                'keep_alive' => '5m',
                'timeout' => 180,
            ],
        ]);
    }

    private function ollamaReply(string $content = 'مسقط هي عاصمة عُمان.', string $doneReason = 'stop', array $extra = []): array
    {
        return array_merge([
            'model' => 'qwen3:0.6b',
            'created_at' => '2026-10-22T10:00:00Z',
            'message' => ['role' => 'assistant', 'content' => $content],
            'done' => true,
            'done_reason' => $doneReason,
            'prompt_eval_count' => 25,
            'eval_count' => 8,
        ], $extra);
    }

    private function ask(array $data = [])
    {
        return $this->actingAs(User::factory()->create())
            ->postJson('/assistant/chat', array_merge(['task' => 'chat', 'message' => 'ما هي عاصمة عُمان؟'], $data));
    }

    // --- Selection & defaults ---------------------------------------------

    public function test_kimi_stays_the_default_provider()
    {
        // Ollama is opt-in only: the code default and the documented .env value both stay Kimi.
        $this->assertStringContainsString("env('AI_PROVIDER', 'kimi')", file_get_contents(config_path('ai.php')));
        $this->assertMatchesRegularExpression('/^AI_PROVIDER=kimi$/m', file_get_contents(base_path('.env.example')));
    }

    public function test_manager_builds_each_provider_from_its_driver()
    {
        $this->assertInstanceOf(OllamaProvider::class, app(AiManager::class)->provider('ollama'));
        $this->assertInstanceOf(KimiProvider::class, app(AiManager::class)->provider('kimi'));
    }

    public function test_no_api_key_is_needed_to_be_configured()
    {
        $provider = app(AiManager::class)->provider('ollama');

        $this->assertTrue($provider->isConfigured());
        $this->assertSame('ollama', $provider->name());
        $this->assertSame('qwen3:0.6b', $provider->model());
    }

    public function test_missing_endpoint_or_model_is_reported_as_not_configured()
    {
        Http::fake();
        config(['ai.providers.ollama.base_url' => '']);

        $this->actingAs(User::factory()->create())->get('/assistant')
            ->assertInertia(fn (Assert $page) => $page->where('configured', false));
        $this->ask()->assertStatus(503)->assertJson(['message' => __('ai.errors.not_configured')]);

        Http::assertNothingSent();
        $this->assertSame(0, AiRequest::count());
    }

    // --- Request format -----------------------------------------------------

    public function test_request_uses_the_native_chat_api_with_limits()
    {
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply())]);

        $this->ask(['history' => [['role' => 'user', 'content' => 'مرحبا'], ['role' => 'assistant', 'content' => 'أهلاً']]])
            ->assertOk()
            ->assertJson(['reply' => 'مسقط هي عاصمة عُمان.', 'truncated' => false, 'remainingToday' => 99]);

        Http::assertSent(function (Request $request) {
            $body = $request->data();

            return $request->url() === self::HOST.'/api/chat'
                && $request->method() === 'POST'
                && $body['model'] === 'qwen3:0.6b'
                && $body['stream'] === false
                && $body['think'] === false
                && $body['options']['num_predict'] === 512
                && $body['options']['num_ctx'] === 4096
                && $body['keep_alive'] === '5m'
                && ! array_key_exists('temperature', $body)
                && $body['messages'][0]['role'] === 'system'
                && count($body['messages']) === 4
                && ! $request->hasHeader('Authorization'); // no key for a local model
        });
    }

    public function test_bearer_token_is_sent_only_when_configured_for_a_proxy()
    {
        config(['ai.providers.ollama.api_key' => 'proxy-test-token']);
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply())]);

        $this->ask()->assertOk();

        Http::assertSent(fn (Request $request) => $request->hasHeader('Authorization', 'Bearer proxy-test-token'));
    }

    public function test_think_field_can_be_omitted_for_models_without_thinking()
    {
        config(['ai.providers.ollama.think' => '']);
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply())]);

        $this->ask()->assertOk();

        Http::assertSent(fn (Request $request) => ! array_key_exists('think', $request->data()));
    }

    /**
     * @return array<string, array{0: mixed, 1: bool|null}> [config value, expected "think" sent (null = omitted)]
     */
    public static function thinkValues(): array
    {
        return [
            'boolean false (what env() returns for OLLAMA_THINK=false)' => [false, false],
            'boolean true (what env() returns for OLLAMA_THINK=true)' => [true, true],
            'string "false" (config default)' => ['false', false],
            'string "true"' => ['true', true],
            'uppercase "FALSE"' => ['FALSE', false],
            'empty string' => ['', null],
            'null' => [null, null],
            'unknown value' => ['maybe', null],
        ];
    }

    #[DataProvider('thinkValues')]
    public function test_think_setting_accepts_booleans_and_strings(mixed $value, ?bool $expected)
    {
        config(['ai.providers.ollama.think' => $value]);
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply())]);

        $this->ask()->assertOk();

        Http::assertSent(fn (Request $request) => $expected === null
            ? ! array_key_exists('think', $request->data())
            : $request['think'] === $expected);
    }

    #[DataProvider('realEnvValues')]
    public function test_think_from_real_laravel_env_loading(?string $envValue, bool|string $expectedConfig, bool $expectedSent)
    {
        // Regression: load config/ai.php exactly as Laravel does, with OLLAMA_THINK set in
        // the process environment (like a line in .env), instead of injecting config values.
        $this->setEnv('OLLAMA_THINK', $envValue);

        try {
            $config = (require config_path('ai.php'))['providers']['ollama'];
        } finally {
            $this->setEnv('OLLAMA_THINK', null);
        }

        $this->assertSame($expectedConfig, $config['think']);

        config(['ai.providers.ollama' => array_merge($config, ['base_url' => self::HOST])]);
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply())]);

        $this->ask()->assertOk();

        Http::assertSent(fn (Request $request) => $request['think'] === $expectedSent);
    }

    /**
     * @return array<string, array{0: ?string, 1: bool|string, 2: bool}>
     */
    public static function realEnvValues(): array
    {
        return [
            'OLLAMA_THINK=false in .env -> env() gives boolean false' => ['false', false, false],
            'OLLAMA_THINK=true in .env -> env() gives boolean true' => ['true', true, true],
            'OLLAMA_THINK not set -> string default "false"' => [null, 'false', false],
        ];
    }

    private function setEnv(string $name, ?string $value): void
    {
        if ($value === null) {
            putenv($name);
            unset($_ENV[$name], $_SERVER[$name]);

            return;
        }

        putenv("{$name}={$value}");
        $_ENV[$name] = $_SERVER[$name] = $value;
    }

    public function test_php_time_limit_is_extended_only_during_the_model_call()
    {
        // Simulates `php artisan serve` with XAMPP's php.ini (120 s). Tests normally run unlimited.
        $original = ini_get('max_execution_time');
        set_time_limit(120);
        $limitDuringCall = null;

        Http::fake(function () use (&$limitDuringCall) {
            $limitDuringCall = ini_get('max_execution_time');

            return Http::response($this->ollamaReply());
        });

        try {
            $this->ask()->assertOk();

            $this->assertSame('195', $limitDuringCall);              // OLLAMA_TIMEOUT (180) + 15 s margin
            $this->assertSame('120', ini_get('max_execution_time')); // restored afterwards
        } finally {
            set_time_limit((int) $original);
        }
    }

    public function test_php_time_limit_is_restored_after_a_timeout_too()
    {
        $original = ini_get('max_execution_time');
        set_time_limit(120);

        Http::fake(fn () => throw new ConnectionException('cURL error 28: Operation timed out after 180001 milliseconds'));

        try {
            $this->ask()->assertStatus(504);

            $this->assertSame('120', ini_get('max_execution_time'));
        } finally {
            set_time_limit((int) $original);
        }
    }

    public function test_unlimited_php_time_limit_is_left_untouched()
    {
        $this->assertSame('0', ini_get('max_execution_time')); // CLI / test runner default
        $limitDuringCall = null;

        Http::fake(function () use (&$limitDuringCall) {
            $limitDuringCall = ini_get('max_execution_time');

            return Http::response($this->ollamaReply());
        });

        $this->ask()->assertOk();

        $this->assertSame('0', $limitDuringCall);
        $this->assertSame('0', ini_get('max_execution_time'));
    }

    public function test_reply_length_is_clamped_to_the_hard_ceiling()
    {
        config(['ai.providers.ollama.max_completion_tokens' => 50000]);
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply())]);

        $this->ask()->assertOk();

        Http::assertSent(fn (Request $request) => $request['options']['num_predict'] === 8192);
    }

    // --- Response mapping --------------------------------------------------

    public function test_usage_is_logged_with_ollama_token_counts_and_no_text()
    {
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply())]);

        $this->ask(['message' => 'نص خاص 7f2c']);

        $row = AiRequest::sole();
        $this->assertSame(['ollama', 'qwen3:0.6b', 'success', 25, 8], [$row->provider, $row->model, $row->status, $row->prompt_tokens, $row->completion_tokens]);
        $this->assertStringNotContainsString('7f2c', json_encode($row->getAttributes()));
    }

    public function test_cut_reply_is_flagged_as_truncated()
    {
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply('جواب طويل…', 'length'))]);

        $this->ask()->assertOk()->assertJson(['truncated' => true]);
    }

    public function test_thinking_is_never_shown_to_users()
    {
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply(
            '<think>internal reasoning</think>الجواب النهائي',
            extra: ['message' => ['role' => 'assistant', 'content' => '<think>internal reasoning</think>الجواب النهائي', 'thinking' => 'more reasoning']],
        ))]);

        $response = $this->ask()->assertOk()->assertJson(['reply' => 'الجواب النهائي']);

        $this->assertStringNotContainsString('reasoning', $response->getContent());
    }

    public function test_public_api_contract_is_unchanged_with_ollama()
    {
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply())]);
        $key = User::factory()->create()->createToken('k', ['ai:chat'])->plainTextToken;

        $this->postJson('/api/v1/ai/chat', ['message' => 'hi'], ['Authorization' => 'Bearer '.$key])
            ->assertOk()
            ->assertExactJson([
                'data' => ['reply' => 'مسقط هي عاصمة عُمان.', 'truncated' => false, 'model' => 'qwen3:0.6b'],
                'usage' => ['prompt_tokens' => 25, 'completion_tokens' => 8, 'remaining_today' => 99],
            ]);
    }

    // --- Failures -------------------------------------------------------------

    public function test_ollama_not_running_is_reported_as_unavailable()
    {
        Http::fake(fn () => throw new ConnectionException('cURL error 7: Failed to connect to ollama.test port 11434: Connection refused'));

        $this->ask()->assertStatus(502)->assertJson(['message' => __('ai.errors.unavailable')]);
        $this->assertSame('unavailable', AiRequest::sole()->error_type);
    }

    public function test_slow_model_timeout_is_reported()
    {
        Http::fake(fn () => throw new ConnectionException('cURL error 28: Operation timed out after 180001 milliseconds'));

        $this->ask()->assertStatus(504)->assertJson(['message' => __('ai.errors.timeout')]);
    }

    public function test_missing_model_and_out_of_memory_are_unavailable_and_not_retried()
    {
        foreach ([404 => "model 'qwen3:0.6b' not found", 500 => 'model requires more system memory than is available'] as $status => $error) {
            Http::fake([self::HOST.'/*' => Http::response(['error' => $error], $status)]);

            $this->ask()->assertStatus(502)->assertJson(['message' => __('ai.errors.unavailable')]);

            Http::assertSentCount(1); // exactly one request: no retries
        }
    }

    public function test_proxy_auth_failure_is_reported_safely()
    {
        Http::fake([self::HOST.'/*' => Http::response(['error' => 'unauthorized'], 401)]);

        $this->ask()->assertStatus(503)->assertJson(['message' => __('ai.errors.auth')]);
    }

    public function test_empty_reply_is_reported()
    {
        Http::fake([self::HOST.'/*' => Http::response($this->ollamaReply(''))]);

        $this->ask()->assertStatus(502)->assertJson(['message' => __('ai.errors.empty_reply')]);
    }

    public function test_failure_log_never_contains_the_prompt_or_ollama_error_text()
    {
        Log::spy();
        Http::fake([self::HOST.'/*' => Http::response(['error' => 'cannot process: ما هي عاصمة عُمان؟'], 400)]);

        $this->ask()->assertStatus(502);

        Log::shouldHaveReceived('warning')->withArgs(fn ($message, $context) => $message === 'ai.ollama.failed'
            && $context === ['reason' => 'bad_request', 'status' => 400, 'model' => 'qwen3:0.6b']);
    }
}
