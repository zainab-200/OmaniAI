<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DeveloperPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_and_unverified_users_cannot_open_it()
    {
        $this->get('/developers')->assertRedirect('/login');

        $this->actingAs(User::factory()->unverified()->create())
            ->get('/developers')
            ->assertRedirect(route('verification.notice'));
    }

    public function test_shows_the_real_configuration_values()
    {
        config([
            'app.url' => 'http://127.0.0.1:8000',
            'ai.api_rate_limit_per_minute' => 42,
            'ai.daily_limit' => 77,
            'ai.max_message_chars' => 8000,
            'ai.max_history_messages' => 20,
            'ai.providers.kimi.max_completion_tokens' => 1024,
            'ai.providers.kimi.api_key' => null,
        ]);
        $user = User::factory()->create();
        $user->createToken('k', ['ai:chat']);

        $this->actingAs($user)->get('/developers')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('developers')
                ->where('baseUrl', url('/api/v1'))
                ->where('aiConfigured', false)
                ->where('limits.perMinute', 42)
                ->where('limits.daily', 77)
                ->where('limits.maxMessageChars', 8000)
                ->where('limits.maxHistoryMessages', 20)
                ->where('limits.maxReplyTokens', 1024)
                ->where('limits.maxKeys', User::MAX_API_KEYS)
                ->where('usage.remainingToday', 77)
                ->where('usage.keyCount', 1));
    }

    public function test_local_address_is_flagged_as_local_only()
    {
        $this->actingAs(User::factory()->create())->get('http://127.0.0.1:8000/developers')
            ->assertInertia(fn (Assert $page) => $page->where('isLocal', true));

        $this->actingAs(User::factory()->create())->get('https://api.omaniai.com/developers')
            ->assertInertia(fn (Assert $page) => $page->where('isLocal', false));
    }

    public function test_page_never_contains_keys_or_secrets()
    {
        config(['ai.providers.kimi.api_key' => 'sk-test-kimi-secret']);
        $user = User::factory()->create();
        $token = $user->createToken('k', ['ai:chat']);

        $html = $this->actingAs($user)->get('/developers')->getContent();

        $this->assertStringNotContainsString('sk-test-kimi-secret', $html);
        $this->assertStringNotContainsString($token->accessToken->token, $html);
        $this->assertStringNotContainsString(explode('|', $token->plainTextToken)[1], $html);
    }

    public function test_chat_is_shown_as_in_testing_until_a_real_key_test()
    {
        // Honesty guard: nothing AI-related may be labelled "available" before the real Kimi test.
        $page = file_get_contents(resource_path('js/pages/developers.tsx'));
        $services = file_get_contents(resource_path('js/lib/services.ts'));

        $this->assertStringContainsString("endpointStatus: ServiceStatus = 'testing'", $page);
        $this->assertMatchesRegularExpression("/textAssistant: \\{[^}]*status: 'testing'/", $services);
        $this->assertStringNotContainsString("'available'", $services);
    }

    public function test_status_label_exists_in_both_languages()
    {
        $en = file_get_contents(resource_path('js/i18n/en.ts'));
        $ar = file_get_contents(resource_path('js/i18n/ar.ts'));

        $this->assertStringContainsString("testing: 'In testing'", $en);
        $this->assertStringContainsString("testing: 'قيد التجربة'", $ar);
    }

    public function test_code_examples_use_only_the_placeholder_key()
    {
        $source = file_get_contents(resource_path('js/lib/api-examples.ts'));

        $this->assertStringContainsString('YOUR_API_KEY', $source);
        $this->assertDoesNotMatchRegularExpression('/omni_[A-Za-z0-9]{10,}|sk-[A-Za-z0-9]{10,}/', $source);
    }
}
