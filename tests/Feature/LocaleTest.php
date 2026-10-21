<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LocaleTest extends TestCase
{
    use RefreshDatabase;

    public function test_arabic_is_the_default_locale_with_rtl_direction()
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('<html lang="ar" dir="rtl">', false);
    }

    public function test_user_can_switch_to_english()
    {
        $this->from('/')->post('/locale/en')->assertRedirect('/');

        $this->assertSame('en', session('locale'));

        $this->get('/')->assertSee('<html lang="en" dir="ltr">', false);
    }

    public function test_user_can_switch_back_to_arabic()
    {
        $this->withSession(['locale' => 'en'])->post('/locale/ar');

        $this->assertSame('ar', session('locale'));
        $this->get('/')->assertSee('<html lang="ar" dir="rtl">', false);
    }

    public function test_unsupported_locale_is_rejected()
    {
        $this->post('/locale/fr')->assertNotFound();

        $this->assertNull(session('locale'));
    }

    public function test_invalid_locale_in_session_falls_back_to_default()
    {
        $this->withSession(['locale' => 'xx'])
            ->get('/')
            ->assertSee('<html lang="ar" dir="rtl">', false);
    }

    public function test_locale_is_shared_with_the_frontend()
    {
        $this->withSession(['locale' => 'en'])
            ->get('/')
            ->assertInertia(fn ($page) => $page->component('welcome')->where('locale', 'en'));
    }
}
