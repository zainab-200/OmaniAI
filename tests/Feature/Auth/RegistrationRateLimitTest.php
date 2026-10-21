<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * BUG-01: POST /register is limited per IP to 5 attempts per minute and 20 per hour.
 */
class RegistrationRateLimitTest extends TestCase
{
    use RefreshDatabase;

    /** An invalid attempt (passwords differ): counts toward the limit but never creates an account. */
    private function attempt(string $ip = '10.0.0.1', array $session = [])
    {
        return $this->withServerVariables(['REMOTE_ADDR' => $ip])
            ->withSession($session)
            ->from('/register')
            ->post('/register', [
                'name' => 'Spam',
                'email' => 'spam@example.com',
                'password' => 'omani-pass-2026',
                'password_confirmation' => 'different-2026',
            ]);
    }

    private function assertThrottled($response, string $locale = 'ar'): void
    {
        $response->assertRedirect('/register')
            ->assertSessionHasErrors(['email' => trans('auth.register_throttle', ['minutes' => 1], $locale)]);
    }

    public function test_sixth_attempt_in_a_minute_is_blocked_with_an_arabic_message()
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->attempt()->assertSessionHasErrors('password'); // normal validation error
        }

        $this->assertThrottled($this->attempt(session: ['locale' => 'ar']), 'ar');
    }

    public function test_message_is_in_english_when_the_interface_is_english()
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->attempt();
        }

        $this->assertThrottled($this->attempt(session: ['locale' => 'en']), 'en');
    }

    public function test_a_valid_registration_is_also_blocked_after_the_limit()
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->attempt();
        }

        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.1'])->from('/register')->post('/register', [
            'name' => 'Real Person',
            'email' => 'real@example.com',
            'password' => 'omani-pass-2026',
            'password_confirmation' => 'omani-pass-2026',
        ])->assertSessionHasErrors('email');

        $this->assertDatabaseMissing('users', ['email' => 'real@example.com']);
        $this->assertGuest();
    }

    public function test_limit_resets_after_a_minute()
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->attempt();
        }
        $this->assertThrottled($this->attempt());

        $this->travel(61)->seconds();

        $this->attempt()->assertSessionHasErrors('password'); // allowed again (normal validation error)
    }

    public function test_twenty_attempts_per_hour_even_when_spread_over_minutes()
    {
        // 4 attempts per minute for 5 minutes = 20 (never hits the per-minute limit).
        for ($minute = 0; $minute < 5; $minute++) {
            for ($i = 0; $i < 4; $i++) {
                $this->attempt()->assertSessionHasErrors('password');
            }
            $this->travel(61)->seconds();
        }

        $response = $this->attempt();

        $response->assertRedirect('/register')->assertSessionHasErrors('email');
        $this->assertStringContainsString(
            'محاولات تسجيل كثيرة',
            session('errors')->first('email'),
        );
    }

    public function test_the_limit_is_per_ip()
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->attempt('10.0.0.1');
        }
        $this->assertThrottled($this->attempt('10.0.0.1'));

        $this->attempt('10.0.0.2')->assertSessionHasErrors('password'); // another device is not affected
    }

    public function test_json_clients_get_429_with_retry_after()
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->attempt();
        }

        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.1'])
            ->postJson('/register', ['name' => 'x'])
            ->assertStatus(429)
            ->assertHeader('Retry-After')
            ->assertJsonPath('errors.email.0', trans('auth.register_throttle', ['minutes' => 1], 'ar'));
    }

    public function test_other_rate_limit_messages_also_follow_the_users_language()
    {
        // Same middleware-order fix also covers the assistant's per-minute limit.
        config(['ai.rate_limit_per_minute' => 1, 'ai.providers.kimi.api_key' => null]);
        $user = User::factory()->create();

        $this->actingAs($user)->withSession(['locale' => 'en'])->postJson('/assistant/chat', ['task' => 'chat', 'message' => 'a']);
        $this->actingAs($user)->withSession(['locale' => 'en'])->postJson('/assistant/chat', ['task' => 'chat', 'message' => 'b'])
            ->assertStatus(429)
            ->assertJsonPath('message', trans('ai.errors.too_fast', [], 'en'));
    }

    public function test_normal_registration_still_works()
    {
        $this->post('/register', [
            'name' => 'New User',
            'email' => 'new@example.com',
            'password' => 'omani-pass-2026',
            'password_confirmation' => 'omani-pass-2026',
        ])->assertRedirect(route('dashboard', absolute: false));

        $this->assertTrue(User::where('email', 'new@example.com')->exists());
    }
}
