<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\AiRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UsageLogTest extends TestCase
{
    use RefreshDatabase;

    private function log(User $user, array $attributes = []): AiRequest
    {
        return AiRequest::create(array_merge([
            'user_id' => $user->id,
            'channel' => 'web',
            'task' => 'chat',
            'provider' => 'kimi',
            'model' => 'kimi-k2.6',
            'status' => 'success',
            'prompt_tokens' => 10,
            'completion_tokens' => 5,
            'latency_ms' => 800,
        ], $attributes));
    }

    private function admin(): User
    {
        $admin = User::factory()->create();
        $admin->forceFill(['role' => UserRole::Admin])->save();

        return $admin;
    }

    public function test_guests_and_unverified_users_cannot_see_usage()
    {
        $this->get('/usage')->assertRedirect('/login');
        $this->actingAs(User::factory()->unverified()->create())->get('/usage')->assertRedirect(route('verification.notice'));
    }

    public function test_user_sees_only_their_own_requests()
    {
        $me = User::factory()->create();
        $other = User::factory()->create();
        $this->log($me);
        $this->log($other);
        $this->log($other);

        $this->actingAs($me)->get('/usage')->assertInertia(fn (Assert $page) => $page
            ->component('usage')
            ->has('logs.data', 1)
            ->where('logs.data.0.channel', 'web')
            ->where('summary.today.requests', 1)
            ->where('summary.today.tokens', 15));
    }

    public function test_rows_contain_only_metadata()
    {
        $me = User::factory()->create();
        $this->log($me);

        $this->actingAs($me)->get('/usage')->assertInertia(fn (Assert $page) => $page
            ->has('logs.data.0', fn (Assert $row) => $row->hasAll([
                'id', 'created_at', 'channel', 'api_key_id', 'api_key_name', 'task', 'model',
                'status', 'error_type', 'prompt_tokens', 'completion_tokens', 'latency_ms',
            ])->missing('user_id')));
    }

    public function test_api_key_name_is_shown_and_revoked_keys_still_show_their_id()
    {
        $me = User::factory()->create();
        $token = $me->createToken('My server', ['ai:chat'])->accessToken;
        $this->log($me, ['channel' => 'api', 'api_key_id' => $token->id]);
        $this->log($me, ['channel' => 'api', 'api_key_id' => 999999]);

        $this->actingAs($me)->get('/usage')->assertInertia(fn (Assert $page) => $page
            ->where('logs.data.0.api_key_id', 999999)
            ->where('logs.data.0.api_key_name', null)
            ->where('logs.data.1.api_key_name', 'My server'));
    }

    public function test_another_users_key_name_is_never_revealed()
    {
        $me = User::factory()->create();
        $otherToken = User::factory()->create()->createToken('Secret project', ['ai:chat'])->accessToken;
        // Defensive: even a (corrupted) row pointing at someone else's key must not leak its name.
        $this->log($me, ['channel' => 'api', 'api_key_id' => $otherToken->id]);

        $response = $this->actingAs($me)->get('/usage');

        $response->assertInertia(fn (Assert $page) => $page->where('logs.data.0.api_key_name', null));
        $this->assertStringNotContainsString('Secret project', $response->getContent());
    }

    public function test_filters_by_channel_and_status()
    {
        $me = User::factory()->create();
        $this->log($me, ['channel' => 'web']);
        $this->log($me, ['channel' => 'api', 'status' => 'error', 'error_type' => 'timeout']);

        $this->actingAs($me)->get('/usage?channel=api')->assertInertia(fn (Assert $page) => $page->has('logs.data', 1)->where('logs.data.0.channel', 'api'));
        $this->actingAs($me)->get('/usage?status=success')->assertInertia(fn (Assert $page) => $page->has('logs.data', 1)->where('logs.data.0.status', 'success'));
        $this->actingAs($me)->get('/usage?channel=hack')->assertSessionHasErrors('channel');
    }

    public function test_week_summary_ignores_older_requests()
    {
        $me = User::factory()->create();
        $this->log($me);
        $old = $this->log($me);
        $old->forceFill(['created_at' => now()->subDays(10)])->save();

        $this->actingAs($me)->get('/usage')->assertInertia(fn (Assert $page) => $page->where('summary.week.requests', 1));
    }

    public function test_admin_overview_is_admin_only()
    {
        $this->actingAs(User::factory()->create())->get('/admin/usage')->assertForbidden();
    }

    public function test_admin_overview_aggregates_per_user()
    {
        $admin = $this->admin();
        $user = User::factory()->create();
        $this->log($user);
        $this->log($user, ['channel' => 'api', 'status' => 'error', 'error_type' => 'timeout', 'prompt_tokens' => null, 'completion_tokens' => null]);

        $this->actingAs($admin)->get('/admin/usage')->assertInertia(fn (Assert $page) => $page
            ->component('admin/usage')
            ->has('rows.data', 1)
            ->where('rows.data.0.user_id', $user->id)
            ->where('rows.data.0.requests', 2)
            ->where('rows.data.0.api_requests', 1)
            ->where('rows.data.0.errors', 1)
            ->where('rows.data.0.tokens', 15)
            ->where('summary.week.requests', 2));
    }
}
