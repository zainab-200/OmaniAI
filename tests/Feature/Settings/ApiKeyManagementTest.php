<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ApiKeyManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_and_unverified_users_cannot_manage_keys()
    {
        $this->get('/settings/api-keys')->assertRedirect('/login');

        $this->actingAs(User::factory()->unverified()->create())
            ->get('/settings/api-keys')
            ->assertRedirect(route('verification.notice'));
    }

    public function test_user_can_create_a_key_and_sees_it_only_once()
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/settings/api-keys', ['name' => 'My site']);

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('settings/api-keys')
            ->where('newKey', fn ($key) => is_string($key) && str_contains($key, '|omni_'))
            ->has('keys', 1)
            ->where('keys.0.name', 'My site')
            ->missing('keys.0.token'));

        $token = $user->tokens()->sole();
        $this->assertSame(['ai:chat'], $token->abilities);
        $this->assertSame(4, strlen($token->last_four));

        // Next visit: the plain key is gone for good.
        $this->actingAs($user)->get('/settings/api-keys')
            ->assertInertia(fn (Assert $page) => $page->where('newKey', null));
    }

    public function test_plain_key_is_not_stored_in_the_session()
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/settings/api-keys', ['name' => 'k']);

        $plain = $response->viewData('page')['props']['newKey'];
        $this->assertStringNotContainsString(explode('|', $plain)[1], json_encode(session()->all()));
    }

    public function test_name_is_required()
    {
        $this->actingAs(User::factory()->create())
            ->post('/settings/api-keys', ['name' => ''])
            ->assertSessionHasErrors('name');
    }

    public function test_at_most_five_keys()
    {
        $user = User::factory()->create();
        for ($i = 1; $i <= User::MAX_API_KEYS; $i++) {
            $user->createToken("k{$i}", ['ai:chat']);
        }

        $this->actingAs($user)->post('/settings/api-keys', ['name' => 'one too many'])->assertSessionHasErrors('name');
        $this->assertSame(User::MAX_API_KEYS, $user->tokens()->count());
    }

    public function test_user_can_revoke_their_own_key()
    {
        $user = User::factory()->create();
        $token = $user->createToken('k', ['ai:chat'])->accessToken;

        $this->actingAs($user)->delete("/settings/api-keys/{$token->id}")
            ->assertRedirect(route('api-keys.index'))
            ->assertSessionHas('success');

        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_user_cannot_revoke_someone_elses_key()
    {
        $owner = User::factory()->create();
        $token = $owner->createToken('k', ['ai:chat'])->accessToken;

        $this->actingAs(User::factory()->create())->delete("/settings/api-keys/{$token->id}")->assertNotFound();
        $this->assertSame(1, $owner->tokens()->count());
    }

    public function test_key_list_never_contains_the_hash()
    {
        $user = User::factory()->create();
        $hash = $user->createToken('k', ['ai:chat'])->accessToken->token;

        $response = $this->actingAs($user)->get('/settings/api-keys');

        $this->assertStringNotContainsString($hash, $response->getContent());
    }
}
