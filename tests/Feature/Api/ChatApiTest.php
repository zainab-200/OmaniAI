<?php

namespace Tests\Feature\Api;

use App\Models\AiRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Public API v1. Kimi is always faked with Http::fake().
 */
class ChatApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'ai.providers.kimi.api_key' => 'sk-test-kimi-key',
            'ai.daily_limit' => 100,
            'ai.api_rate_limit_per_minute' => 60,
        ]);
    }

    private function kimiOk(): void
    {
        Http::fake(['api.moonshot.ai/*' => Http::response([
            'model' => 'kimi-k2.6',
            'choices' => [['message' => ['role' => 'assistant', 'content' => 'API reply'], 'finish_reason' => 'stop']],
            'usage' => ['prompt_tokens' => 20, 'completion_tokens' => 7],
        ])]);
    }

    /** @return array{0: User, 1: string} */
    private function userWithKey(array $abilities = ['ai:chat']): array
    {
        $user = User::factory()->create();

        return [$user, $user->createToken('Test key', $abilities)->plainTextToken];
    }

    private function chat(?string $key, array $body = ['message' => 'Hello'], array $headers = [])
    {
        if ($key !== null) {
            $headers['Authorization'] = 'Bearer '.$key;
        }

        // Within one test the app instance is reused, so forget the user resolved by the
        // previous request (a real HTTP request always starts fresh).
        $this->app['auth']->forgetGuards();

        return $this->postJson('/api/v1/ai/chat', $body, $headers);
    }

    // --- Authentication ---------------------------------------------------

    public function test_missing_key_returns_401_in_the_standard_format()
    {
        $this->chat(null)->assertUnauthorized()->assertExactJson([
            'error' => ['code' => 'unauthenticated', 'message' => __('api.errors.unauthenticated')],
        ]);
    }

    public function test_invalid_key_returns_401()
    {
        $this->chat('1|omni_not-a-real-key')->assertUnauthorized()->assertJsonPath('error.code', 'unauthenticated');
    }

    public function test_revoked_key_returns_401()
    {
        [$user, $key] = $this->userWithKey();
        $user->tokens()->delete();

        $this->chat($key)->assertUnauthorized();
    }

    public function test_a_browser_session_is_not_enough()
    {
        Http::fake();

        $this->actingAs(User::factory()->create(), 'web')->postJson('/api/v1/ai/chat', ['message' => 'Hi'])->assertUnauthorized();
        Http::assertNothingSent();
    }

    public function test_key_without_the_ai_ability_is_forbidden()
    {
        [, $key] = $this->userWithKey(['something-else']);

        $this->chat($key)->assertForbidden()->assertJsonPath('error.code', 'forbidden');
    }

    public function test_suspended_owner_gets_403()
    {
        Http::fake();
        [$user, $key] = $this->userWithKey();
        $user->forceFill(['suspended_at' => now()])->save();

        $this->chat($key)->assertForbidden()->assertJsonPath('error.code', 'account_inactive');
        Http::assertNothingSent();
    }

    public function test_unverified_owner_gets_403()
    {
        $user = User::factory()->unverified()->create();
        $key = $user->createToken('k', ['ai:chat'])->plainTextToken;

        $this->chat($key)->assertForbidden()->assertJsonPath('error.code', 'account_inactive');
    }

    public function test_keys_have_the_omni_prefix_and_are_stored_hashed()
    {
        [$user, $key] = $this->userWithKey();

        [, $secret] = explode('|', $key, 2);
        $this->assertStringStartsWith('omni_', $secret);
        $this->assertSame(hash('sha256', $secret), $user->tokens()->first()->token);
    }

    // --- Success ----------------------------------------------------------

    public function test_successful_chat_response_shape()
    {
        $this->kimiOk();
        [, $key] = $this->userWithKey();

        $this->chat($key, ['message' => 'Summarize this', 'task' => 'summarize'])
            ->assertOk()
            ->assertExactJson([
                'data' => ['reply' => 'API reply', 'truncated' => false, 'model' => 'kimi-k2.6'],
                'usage' => ['prompt_tokens' => 20, 'completion_tokens' => 7, 'remaining_today' => 99],
            ]);
    }

    public function test_task_defaults_to_chat()
    {
        $this->kimiOk();
        [, $key] = $this->userWithKey();

        $this->chat($key)->assertOk();
        $this->assertSame('chat', AiRequest::sole()->task);
    }

    public function test_usage_log_has_only_the_allowed_fields_and_no_text()
    {
        $this->kimiOk();
        [$user, $key] = $this->userWithKey();
        $tokenId = $user->tokens()->first()->id;

        $this->chat($key, ['message' => 'SECRET-PROMPT-TEXT']);

        $row = AiRequest::sole();
        $this->assertSame($user->id, $row->user_id);
        $this->assertSame($tokenId, $row->api_key_id);
        $this->assertSame('api', $row->channel);
        $this->assertSame('success', $row->status);
        $this->assertSame(20, $row->prompt_tokens);
        $this->assertSame(7, $row->completion_tokens);
        $this->assertNotNull($row->latency_ms);
        $this->assertNotNull($row->created_at);

        $stored = json_encode($row->getAttributes());
        $this->assertStringNotContainsString('SECRET-PROMPT-TEXT', $stored);
        $this->assertStringNotContainsString('API reply', $stored);
        $this->assertStringNotContainsString($key, $stored);
    }

    public function test_log_keeps_the_key_id_after_the_key_is_revoked()
    {
        $this->kimiOk();
        [$user, $key] = $this->userWithKey();
        $tokenId = $user->tokens()->first()->id;

        $this->chat($key);
        $user->tokens()->delete();

        $this->assertSame($tokenId, AiRequest::sole()->api_key_id);
    }

    public function test_usage_endpoint()
    {
        $this->kimiOk();
        [, $key] = $this->userWithKey();
        $this->chat($key);

        $this->getJson('/api/v1/usage', ['Authorization' => 'Bearer '.$key])
            ->assertOk()
            ->assertJsonPath('data.daily_limit', 100)
            ->assertJsonPath('data.used_today', 1)
            ->assertJsonPath('data.remaining_today', 99)
            ->assertJsonPath('data.rate_limit_per_minute', 60);
    }

    // --- Validation & errors ---------------------------------------------

    public function test_validation_errors_use_the_standard_format()
    {
        Http::fake();
        [, $key] = $this->userWithKey();

        $this->chat($key, ['message' => '', 'task' => 'hack'])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['code', 'message', 'details' => ['message', 'task']]]);

        Http::assertNothingSent();
    }

    public function test_messages_switch_to_arabic_with_accept_language()
    {
        $this->chat(null, headers: ['Accept-Language' => 'ar'])
            ->assertJsonPath('error.message', trans('api.errors.unauthenticated', [], 'ar'));
    }

    public function test_unknown_endpoint_and_wrong_method()
    {
        [, $key] = $this->userWithKey();

        $this->getJson('/api/v1/nope', ['Authorization' => 'Bearer '.$key])->assertNotFound()->assertJsonPath('error.code', 'not_found')
            ->assertJsonPath('error.message', trans('api.errors.not_found', [], 'en')); // English even though the site default is Arabic
        $this->getJson('/api/v1/ai/chat', ['Authorization' => 'Bearer '.$key])->assertStatus(405)->assertJsonPath('error.code', 'method_not_allowed');
    }

    public function test_provider_errors_are_safe()
    {
        Http::fake(['api.moonshot.ai/*' => Http::response(['error' => ['message' => 'internal kimi detail']], 401)]);
        [, $key] = $this->userWithKey();

        $response = $this->chat($key)->assertStatus(503)->assertJsonPath('error.code', 'ai_unavailable');
        $this->assertStringNotContainsString('internal kimi detail', $response->getContent());
    }

    public function test_provider_timeout()
    {
        Http::fake(fn () => throw new ConnectionException('cURL error 28: Operation timed out'));
        [, $key] = $this->userWithKey();

        $this->chat($key)->assertStatus(504)->assertJsonPath('error.code', 'ai_timeout');
    }

    // --- Limits -----------------------------------------------------------

    public function test_per_key_rate_limit()
    {
        config(['ai.api_rate_limit_per_minute' => 2]);
        $this->kimiOk();
        [, $key] = $this->userWithKey();

        $this->chat($key)->assertOk();
        $this->chat($key)->assertOk();
        $this->chat($key)->assertStatus(429)->assertJsonPath('error.code', 'rate_limited')->assertHeader('Retry-After');
    }

    public function test_rate_limit_is_per_key()
    {
        config(['ai.api_rate_limit_per_minute' => 1]);
        $this->kimiOk();
        $user = User::factory()->create();
        $keyA = $user->createToken('A', ['ai:chat'])->plainTextToken;
        $keyB = $user->createToken('B', ['ai:chat'])->plainTextToken;

        $this->chat($keyA)->assertOk();
        $this->chat($keyA)->assertStatus(429);
        $this->chat($keyB)->assertOk();
    }

    public function test_daily_limit_is_shared_between_website_and_api_and_all_keys()
    {
        config(['ai.daily_limit' => 3]);
        $this->kimiOk();
        $user = User::factory()->create();
        $keyA = $user->createToken('A', ['ai:chat'])->plainTextToken;
        $keyB = $user->createToken('B', ['ai:chat'])->plainTextToken;

        $this->actingAs($user)->postJson('/assistant/chat', ['task' => 'chat', 'message' => 'web'])->assertOk();
        $this->chat($keyA)->assertOk();
        $this->chat($keyB)->assertOk()->assertJsonPath('usage.remaining_today', 0);

        $this->chat($keyB)->assertStatus(429)->assertJsonPath('error.code', 'daily_limit_reached')->assertHeader('Retry-After');
        Http::assertSentCount(3);
    }

    public function test_cors_does_not_allow_browser_origins_by_default()
    {
        $this->call('OPTIONS', '/api/v1/ai/chat', server: [
            'HTTP_ORIGIN' => 'https://evil.example',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->assertHeaderMissing('Access-Control-Allow-Origin');
    }
}
