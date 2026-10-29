<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    private function admin(array $attributes = []): User
    {
        $admin = User::factory()->create($attributes);
        $admin->forceFill(['role' => UserRole::Admin])->save();

        return $admin;
    }

    // --- Access control -------------------------------------------------

    public function test_guests_are_redirected_to_login()
    {
        $this->get('/admin/users')->assertRedirect('/login');
    }

    public function test_normal_users_get_403_on_every_admin_route()
    {
        $user = User::factory()->create();
        $target = User::factory()->create();

        $this->actingAs($user)->get('/admin/users')->assertForbidden();
        $this->actingAs($user)->patch("/admin/users/{$target->id}/suspend")->assertForbidden();
        $this->actingAs($user)->patch("/admin/users/{$target->id}/activate")->assertForbidden();
        $this->actingAs($user)->patch("/admin/users/{$target->id}/role", ['role' => 'admin'])->assertForbidden();

        $this->assertFalse($target->refresh()->isSuspended());
        $this->assertFalse($user->refresh()->isAdmin());
    }

    public function test_unverified_admins_are_sent_to_verify_email()
    {
        $admin = User::factory()->unverified()->create()->forceFill(['role' => UserRole::Admin]);
        $admin->save();

        $this->actingAs($admin)->get('/admin/users')->assertRedirect(route('verification.notice'));
    }

    public function test_admin_can_see_the_user_list()
    {
        $admin = $this->admin();
        User::factory()->count(3)->create();

        $this->actingAs($admin)->get('/admin/users')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/users')
                ->where('users.total', 4)
                ->has('users.data', 4)
                ->has('users.data.0', fn (Assert $user) => $user
                    ->hasAll(['id', 'name', 'email', 'role', 'email_verified', 'suspended', 'created_at'])
                    ->missing('password')
                    ->missing('remember_token')));
    }

    public function test_admin_can_search_by_name_or_email()
    {
        $admin = $this->admin(['name' => 'Admin Person', 'email' => 'admin@example.com']);
        User::factory()->create(['name' => 'Salim Al Harthy', 'email' => 'salim@example.com']);
        User::factory()->create(['name' => 'Other', 'email' => 'other@example.com']);

        $this->actingAs($admin)->get('/admin/users?search=Salim')
            ->assertInertia(fn (Assert $page) => $page->where('users.total', 1)->where('users.data.0.email', 'salim@example.com'));

        $this->actingAs($admin)->get('/admin/users?search=other@')
            ->assertInertia(fn (Assert $page) => $page->where('users.total', 1)->where('users.data.0.name', 'Other'));
    }

    public function test_search_wildcards_are_treated_literally()
    {
        $admin = $this->admin();
        User::factory()->count(2)->create();

        $this->actingAs($admin)->get('/admin/users?search=%25')
            ->assertInertia(fn (Assert $page) => $page->where('users.total', 0));
    }

    public function test_user_list_is_paginated()
    {
        $admin = $this->admin();
        User::factory()->count(25)->create();

        $this->actingAs($admin)->get('/admin/users')
            ->assertInertia(fn (Assert $page) => $page->has('users.data', 20)->where('users.last_page', 2));
    }

    // --- Suspension -----------------------------------------------------

    public function test_admin_can_suspend_and_reactivate_a_user()
    {
        $admin = $this->admin();
        $user = User::factory()->create();

        $this->actingAs($admin)->patch("/admin/users/{$user->id}/suspend")->assertRedirect()->assertSessionHas('success');
        $this->assertTrue($user->refresh()->isSuspended());

        $this->actingAs($admin)->patch("/admin/users/{$user->id}/activate")->assertRedirect();
        $this->assertFalse($user->refresh()->isSuspended());
    }

    public function test_suspended_user_cannot_log_in()
    {
        $user = User::factory()->create(['suspended_at' => null]);
        $user->forceFill(['suspended_at' => now()])->save();

        $this->post('/login', ['email' => $user->email, 'password' => 'password'])
            ->assertSessionHasErrors(['email' => __('auth.suspended')]);

        $this->assertGuest();
    }

    public function test_suspended_user_with_wrong_password_gets_the_normal_error()
    {
        $user = User::factory()->create();
        $user->forceFill(['suspended_at' => now()])->save();

        $this->post('/login', ['email' => $user->email, 'password' => 'wrong-password'])
            ->assertSessionHasErrors(['email' => __('auth.failed')]);
    }

    public function test_already_logged_in_user_is_kicked_out_after_suspension()
    {
        $user = User::factory()->create();
        $this->actingAs($user)->get('/assistant')->assertOk();

        $user->forceFill(['suspended_at' => now()])->save();

        $this->actingAs($user)->get('/assistant')->assertRedirect(route('login'));
        $this->assertGuest();
    }

    // --- Roles ----------------------------------------------------------

    public function test_admin_can_promote_and_demote_another_user()
    {
        $admin = $this->admin();
        $user = User::factory()->create();

        $this->actingAs($admin)->patch("/admin/users/{$user->id}/role", ['role' => 'admin'])->assertRedirect();
        $this->assertTrue($user->refresh()->isAdmin());

        $this->actingAs($admin)->patch("/admin/users/{$user->id}/role", ['role' => 'user'])->assertRedirect();
        $this->assertFalse($user->refresh()->isAdmin());
    }

    public function test_unknown_role_is_rejected()
    {
        $admin = $this->admin();
        $user = User::factory()->create();

        $this->actingAs($admin)->patch("/admin/users/{$user->id}/role", ['role' => 'superadmin'])->assertSessionHasErrors('role');
        $this->assertSame(UserRole::User, $user->refresh()->role);
    }

    // --- Self-protection (keeps at least one active admin) ---------------

    public function test_admin_cannot_suspend_themselves()
    {
        $admin = $this->admin();

        $this->actingAs($admin)->patch("/admin/users/{$admin->id}/suspend")->assertForbidden();
        $this->assertFalse($admin->refresh()->isSuspended());
    }

    public function test_admin_cannot_change_their_own_role()
    {
        $admin = $this->admin();

        $this->actingAs($admin)->patch("/admin/users/{$admin->id}/role", ['role' => 'user'])->assertForbidden();
        $this->assertTrue($admin->refresh()->isAdmin());
    }

    public function test_the_only_admin_can_never_be_removed()
    {
        $admin = $this->admin();

        $this->actingAs($admin)->patch("/admin/users/{$admin->id}/role", ['role' => 'user']);
        $this->actingAs($admin)->patch("/admin/users/{$admin->id}/suspend");

        $this->assertSame(1, User::where('role', 'admin')->whereNull('suspended_at')->count());
    }

    // --- Frontend sharing -----------------------------------------------

    public function test_is_admin_flag_is_shared_with_the_frontend()
    {
        $this->actingAs($this->admin())->get('/assistant')
            ->assertInertia(fn (Assert $page) => $page->where('auth.isAdmin', true));

        $this->actingAs(User::factory()->create())->get('/assistant')
            ->assertInertia(fn (Assert $page) => $page->where('auth.isAdmin', false));
    }
}
