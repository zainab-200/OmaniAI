<?php

namespace Tests\Feature\Auth;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AccountSecurityTest extends TestCase
{
    use RefreshDatabase;

    private function registrationData(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'omani-pass-2026',
            'password_confirmation' => 'omani-pass-2026',
        ], $overrides);
    }

    public function test_unverified_users_cannot_open_the_dashboard()
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)->get('/dashboard')->assertRedirect(route('verification.notice'));
    }

    public function test_unverified_users_can_still_reach_their_profile_settings()
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)->get('/settings/profile')->assertOk();
    }

    public function test_registration_sends_a_verification_email()
    {
        Notification::fake();

        $this->post('/register', $this->registrationData());

        Notification::assertSentTo(User::where('email', 'test@example.com')->first(), VerifyEmail::class);
    }

    public function test_password_without_numbers_is_rejected()
    {
        $this->post('/register', $this->registrationData([
            'password' => 'onlyletters',
            'password_confirmation' => 'onlyletters',
        ]))->assertSessionHasErrors('password');

        $this->assertGuest();
    }

    public function test_short_password_is_rejected()
    {
        $this->post('/register', $this->registrationData([
            'password' => 'abc123',
            'password_confirmation' => 'abc123',
        ]))->assertSessionHasErrors('password');

        $this->assertGuest();
    }

    public function test_new_users_get_the_user_role()
    {
        $this->post('/register', $this->registrationData());

        $this->assertSame(UserRole::User, User::first()->role);
    }

    public function test_role_cannot_be_set_through_registration()
    {
        $this->post('/register', $this->registrationData(['role' => 'admin']));

        $this->assertSame(UserRole::User, User::first()->role);
    }

    public function test_role_cannot_be_changed_through_profile_update()
    {
        $user = User::factory()->create();

        $this->actingAs($user)->patch('/settings/profile', [
            'name' => $user->name,
            'email' => $user->email,
            'role' => 'admin',
        ]);

        $this->assertFalse($user->refresh()->isAdmin());
    }

    public function test_make_admin_command_grants_and_revokes_admin()
    {
        $user = User::factory()->create(['email' => 'boss@example.com']);

        $this->artisan('omaniai:make-admin', ['email' => 'boss@example.com'])->assertSuccessful();
        $this->assertTrue($user->refresh()->isAdmin());

        $this->artisan('omaniai:make-admin', ['email' => 'boss@example.com', '--revoke' => true])->assertSuccessful();
        $this->assertFalse($user->refresh()->isAdmin());
    }

    public function test_make_admin_command_fails_for_unknown_email()
    {
        $this->artisan('omaniai:make-admin', ['email' => 'nobody@example.com'])->assertFailed();
    }

    public function test_validation_errors_are_in_arabic_when_locale_is_arabic()
    {
        $this->withSession(['locale' => 'ar'])
            ->post('/register', $this->registrationData(['email' => '']))
            ->assertSessionHasErrors(['email' => 'حقل البريد الإلكتروني مطلوب.']);
    }

    public function test_validation_errors_are_in_english_when_locale_is_english()
    {
        $this->withSession(['locale' => 'en'])
            ->post('/register', $this->registrationData(['email' => '']))
            ->assertSessionHasErrors(['email' => 'The email field is required.']);
    }

    public function test_failed_login_message_is_in_arabic()
    {
        $user = User::factory()->create();

        $this->withSession(['locale' => 'ar'])
            ->post('/login', ['email' => $user->email, 'password' => 'wrong-password'])
            ->assertSessionHasErrors(['email' => 'بيانات الدخول غير صحيحة.']);
    }

    public function test_verification_email_is_written_in_arabic()
    {
        app()->setLocale('ar');

        $mail = (new VerifyEmail)->toMail(User::factory()->unverified()->create());

        $this->assertSame('تأكيد البريد الإلكتروني', $mail->subject);
    }

    public function test_remember_me_sets_a_remember_cookie()
    {
        $user = User::factory()->create();

        $response = $this->post('/login', ['email' => $user->email, 'password' => 'password', 'remember' => true]);

        $response->assertCookie(auth()->guard()->getRecallerName());
    }

    public function test_login_is_locked_after_five_failed_attempts()
    {
        $user = User::factory()->create();

        for ($i = 0; $i < 5; $i++) {
            $this->post('/login', ['email' => $user->email, 'password' => 'wrong-password']);
        }

        $this->post('/login', ['email' => $user->email, 'password' => 'password']);

        $this->assertGuest();
    }
}
