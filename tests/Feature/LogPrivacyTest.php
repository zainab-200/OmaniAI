<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

/**
 * Privacy guarantee: the text of a request (message + history) and the AI reply
 * must never be written to the application log — not on success, not on a
 * provider error, and not on an unexpected crash (stack traces).
 *
 * Logs go to a real temporary file so we check exactly what would land in laravel.log.
 */
class LogPrivacyTest extends TestCase
{
    use RefreshDatabase;

    private const PROMPT = 'PRIVATE-PROMPT-7f3a';

    private const HISTORY = 'PRIVATE-HISTORY-91c2';

    private const REPLY = 'PRIVATE-REPLY-5d8e';

    private string $logFile;

    private string $iniAfterBoot;

    protected function setUp(): void
    {
        parent::setUp();

        $this->iniAfterBoot = (string) ini_get('zend.exception_ignore_args');

        // Worst case for the other tests: PHP includes function arguments in stack
        // traces (the XAMPP default), so #[\SensitiveParameter] alone must protect the text.
        ini_set('zend.exception_ignore_args', '0');

        $this->logFile = storage_path('logs/test-privacy-'.uniqid().'.log');
        config([
            'logging.default' => 'privacy',
            'logging.channels.privacy' => ['driver' => 'single', 'path' => $this->logFile, 'level' => 'debug'],
            'ai.providers.kimi.api_key' => 'sk-test-kimi-key',
        ]);
    }

    protected function tearDown(): void
    {
        @unlink($this->logFile);
        parent::tearDown();
    }

    private function log(): string
    {
        return is_file($this->logFile) ? file_get_contents($this->logFile) : '';
    }

    private function assertLogHasNoPrivateText(): void
    {
        $log = $this->log();

        foreach ([self::PROMPT, self::HISTORY, self::REPLY] as $secret) {
            // Also check short prefixes: stack traces truncate long string arguments.
            $this->assertStringNotContainsString(substr($secret, 0, 12), $log, "Private text [{$secret}] leaked into the log.");
        }
    }

    /** Sends the same private content through the website and the API. */
    private function sendThroughBothChannels(): void
    {
        $body = [
            'task' => 'chat',
            'message' => self::PROMPT,
            'history' => [['role' => 'user', 'content' => self::HISTORY]],
        ];

        $user = User::factory()->create();
        $this->actingAs($user)->postJson('/assistant/chat', $body);

        $key = $user->createToken('k', ['ai:chat'])->plainTextToken;
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/v1/ai/chat', $body, ['Authorization' => 'Bearer '.$key]);
    }

    public function test_success_writes_no_private_text()
    {
        Http::fake(['api.moonshot.ai/*' => Http::response([
            'model' => 'kimi-k2.6',
            'choices' => [['message' => ['content' => self::REPLY], 'finish_reason' => 'stop']],
            'usage' => ['prompt_tokens' => 1, 'completion_tokens' => 1],
        ])]);

        $this->sendThroughBothChannels();

        $this->assertLogHasNoPrivateText();
    }

    public function test_provider_errors_that_echo_the_prompt_write_no_private_text()
    {
        foreach ([401, 429, 500, 400] as $status) {
            Http::fake(['api.moonshot.ai/*' => Http::response([
                'error' => ['message' => 'Rejected input: '.self::PROMPT.' / '.self::HISTORY, 'type' => 'test_error'],
            ], $status)]);

            $this->sendThroughBothChannels();
        }

        $this->assertStringContainsString('ai.kimi.failed', $this->log(), 'Provider failures should still be logged (without content).');
        $this->assertLogHasNoPrivateText();
    }

    public function test_timeout_writes_no_private_text()
    {
        Http::fake(fn () => throw new ConnectionException('cURL error 28: Operation timed out'));

        $this->sendThroughBothChannels();

        $this->assertLogHasNoPrivateText();
    }

    public function test_unexpected_crash_stack_trace_writes_no_private_text()
    {
        Http::fake(fn () => throw new RuntimeException('Unexpected failure inside the AI call'));

        $this->sendThroughBothChannels();

        $this->assertStringContainsString('Unexpected failure inside the AI call', $this->log(), 'The crash itself must still be logged.');
        $this->assertStringContainsString('#0 ', $this->log(), 'A stack trace should be present.');
        $this->assertLogHasNoPrivateText();
    }

    public function test_app_boot_turns_off_arguments_in_stack_traces()
    {
        // Second safety layer, set in AppServiceProvider::register().
        $this->assertSame('1', $this->iniAfterBoot);
    }

    public function test_validation_errors_write_no_private_text()
    {
        $user = User::factory()->create();
        $tooLong = self::PROMPT.str_repeat('x', 9000);

        $this->actingAs($user)->postJson('/assistant/chat', ['task' => 'chat', 'message' => $tooLong])->assertUnprocessable();

        $this->assertLogHasNoPrivateText();
    }
}
