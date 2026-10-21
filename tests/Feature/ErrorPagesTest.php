<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ErrorPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_404_page_is_branded_and_bilingual()
    {
        $response = $this->get('/this-page-does-not-exist');

        $response->assertNotFound()
            ->assertSee('OmaniAI')
            ->assertSee('الصفحة غير موجودة')
            ->assertSee('Page not found')
            ->assertSee('dir="rtl"', false);
    }

    public function test_403_page_is_branded_and_bilingual()
    {
        $this->actingAs(User::factory()->create())
            ->get('/admin/users')
            ->assertForbidden()
            ->assertSee('لا تملك صلاحية الوصول')
            ->assertSee('Access denied');
    }

    public function test_every_error_view_renders_both_languages()
    {
        // CSRF (419) is skipped while running unit tests, so the views are rendered directly here;
        // the real 419 response is checked live in the QA report.
        foreach ([401, 403, 404, 419, 429, 500, 503] as $code) {
            $html = view("errors.{$code}")->render();

            $this->assertStringContainsString('OmaniAI', $html, "errors.{$code}");
            $this->assertMatchesRegularExpression('/[\x{0600}-\x{06FF}]/u', $html, "errors.{$code} has no Arabic");
            $this->assertStringContainsString('Back to home', $html, "errors.{$code}");
        }
    }

    public function test_api_errors_still_return_json_not_html()
    {
        $this->getJson('/api/v1/nope')->assertNotFound()->assertJsonPath('error.code', 'not_found');
    }

    public function test_forgot_password_message_is_translated_to_arabic()
    {
        $this->withSession(['locale' => 'ar'])
            ->post('/forgot-password', ['email' => 'someone@example.com'])
            ->assertSessionHas('status', 'سنرسل رابط إعادة التعيين إذا كان الحساب موجوداً.');
    }
}
