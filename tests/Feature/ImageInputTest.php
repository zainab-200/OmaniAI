<?php

namespace Tests\Feature;

use App\Models\AiRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * Images in the website assistant: validated server-side, sent to Kimi's vision model
 * with that message only, never stored or logged. All HTTP calls are faked.
 */
class ImageInputTest extends TestCase
{
    use RefreshDatabase;

    private const CHAT_URL = 'https://api.moonshot.ai/v1/chat/completions';

    /** Real 1×1 images. */
    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    private const GIF = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

    private string $logFile;

    protected function setUp(): void
    {
        parent::setUp();

        $this->logFile = storage_path('logs/test-images-'.uniqid().'.log');

        config([
            'ai.default' => 'kimi',
            'ai.providers.kimi.api_key' => 'sk-test-kimi-key',
            'ai.providers.kimi.base_url' => 'https://api.moonshot.ai/v1',
            'ai.providers.kimi.vision' => true,
            'ai.images.enabled' => true,
            'ai.images.max_bytes' => 5 * 1024 * 1024,
            'ai.daily_limit' => 100,
            'logging.default' => 'images',
            'logging.channels.images' => ['driver' => 'single', 'path' => $this->logFile, 'level' => 'debug'],
        ]);
    }

    protected function tearDown(): void
    {
        @unlink($this->logFile);
        parent::tearDown();
    }

    private function png(): string
    {
        return 'data:image/png;base64,'.self::PNG;
    }

    private function fakeKimi(int $status = 200): void
    {
        Http::fake([self::CHAT_URL => Http::response($status === 200 ? [
            'model' => 'kimi-k2.6',
            'choices' => [['message' => ['role' => 'assistant', 'content' => 'A white pixel.'], 'finish_reason' => 'stop']],
            'usage' => ['prompt_tokens' => 50, 'completion_tokens' => 5],
        ] : ['error' => ['message' => 'oops']], $status)]);
    }

    private function send(array $data)
    {
        return $this->actingAs(User::factory()->create())->postJson('/assistant/chat', array_merge(['task' => 'chat'], $data));
    }

    /** @return list<array<string, mixed>> messages of the last chat call */
    private function sentMessages(): array
    {
        $calls = Http::recorded(fn (Request $r) => $r->url() === self::CHAT_URL)->map(fn ($pair) => $pair[0])->values()->all();

        return end($calls)->data()['messages'];
    }

    private function log(): string
    {
        return is_file($this->logFile) ? file_get_contents($this->logFile) : '';
    }

    public function test_page_says_whether_images_can_be_sent()
    {
        $user = User::factory()->create();

        $this->actingAs($user)->get('/assistant')
            ->assertInertia(fn (Assert $page) => $page->where('imagesAvailable', true)->where('maxImageBytes', 5 * 1024 * 1024));

        config(['ai.images.enabled' => false]);
        $this->actingAs($user)->get('/assistant')->assertInertia(fn (Assert $page) => $page->where('imagesAvailable', false));

        // Ollama's default model reads text only.
        config(['ai.images.enabled' => true, 'ai.default' => 'ollama']);
        $this->actingAs($user)->get('/assistant')->assertInertia(fn (Assert $page) => $page->where('imagesAvailable', false));
    }

    public function test_sends_the_image_with_the_latest_message_only()
    {
        $this->fakeKimi();

        $this->send([
            'message' => 'What is in this picture?',
            'history' => [['role' => 'user', 'content' => '[image]'], ['role' => 'assistant', 'content' => 'Earlier answer']],
            'image' => $this->png(),
        ])->assertOk()->assertJsonPath('reply', 'A white pixel.');

        $messages = $this->sentMessages();
        $last = end($messages);

        $this->assertSame('user', $last['role']);
        $this->assertSame([
            ['type' => 'image_url', 'image_url' => ['url' => $this->png()]],
            ['type' => 'text', 'text' => 'What is in this picture?'],
        ], $last['content']);

        // System prompt and history stay plain text.
        foreach (array_slice($messages, 0, -1) as $message) {
            $this->assertIsString($message['content']);
        }

        $this->assertSame(1, AiRequest::count());
    }

    public function test_an_image_without_text_is_described()
    {
        $this->fakeKimi();

        $this->send(['image' => 'data:image/gif;base64,'.self::GIF])->assertOk();

        $last = $this->sentMessages();
        $this->assertStringContainsString('without text. Describe it', end($last)['content'][1]['text']);
    }

    public function test_a_message_needs_text_or_an_image()
    {
        Http::fake();

        $this->send(['message' => ''])->assertStatus(422)->assertJsonValidationErrors('message');

        Http::assertNothingSent();
    }

    /** A 5000×10 PNG header: getimagesize reads only the IHDR chunk. */
    private static function hugePng(): string
    {
        return 'data:image/png;base64,'.base64_encode("\x89PNG\r\n\x1a\n".pack('N', 13).'IHDR'.pack('NN', 5000, 10)."\x08\x02\x00\x00\x00".pack('N', 0));
    }

    public function test_rejects_anything_that_is_not_a_real_supported_image()
    {
        Http::fake();

        $bad = [
            'svg' => 'data:image/svg+xml;base64,'.base64_encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
            'declared jpeg but png' => 'data:image/jpeg;base64,'.self::PNG,
            'not an image' => 'data:image/png;base64,'.base64_encode('hello world, not a picture'),
            'broken base64' => 'data:image/png;base64,@@@@',
            'remote url' => 'https://example.com/cat.png',
            'too many pixels' => self::hugePng(),
        ];

        foreach ($bad as $case => $image) {
            $response = $this->send(['message' => 'Look', 'image' => $image])->assertStatus(422);
            $this->assertArrayHasKey('image', $response->json('errors'), "Case [{$case}] should be rejected.");
        }

        Http::assertNothingSent();
        $this->assertSame(0, AiRequest::count());
    }

    public function test_rejects_images_over_the_size_limit()
    {
        config(['ai.images.max_bytes' => 40]);
        Http::fake();

        $this->send(['message' => 'Look', 'image' => $this->png()])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['image' => __('ai.image.too_large', ['mb' => 0])]);
    }

    public function test_images_turned_off_are_refused_before_any_call()
    {
        config(['ai.images.enabled' => false]);
        Http::fake();

        $this->send(['message' => 'Look', 'image' => $this->png()])
            ->assertStatus(422)
            ->assertJsonPath('message', __('ai.errors.images_unsupported'));

        Http::assertNothingSent();
        $this->assertSame(0, AiRequest::count());
    }

    public function test_a_text_only_provider_refuses_images()
    {
        config(['ai.default' => 'ollama', 'ai.providers.ollama.base_url' => 'http://ollama.test:11434']);
        Http::fake();

        $this->send(['message' => 'Look', 'image' => $this->png()])->assertStatus(422);

        Http::assertNothingSent();
    }

    public function test_the_public_api_never_sends_images()
    {
        $this->fakeKimi();
        $key = User::factory()->create()->createToken('k', ['ai:chat'])->plainTextToken;

        $this->postJson('/api/v1/ai/chat', ['message' => 'Hi', 'image' => $this->png()], ['Authorization' => 'Bearer '.$key])->assertOk();

        $messages = $this->sentMessages();
        $this->assertSame('Hi', end($messages)['content']);
    }

    public function test_image_data_never_reaches_the_log()
    {
        $this->fakeKimi(500);
        $this->send(['message' => 'Look', 'image' => $this->png()]);

        $this->send(['message' => 'Look', 'image' => 'data:image/jpeg;base64,'.self::PNG]); // validation failure

        $log = $this->log();
        $this->assertStringContainsString('ai.kimi.failed', $log);
        $this->assertStringNotContainsString(substr(self::PNG, 0, 20), $log);
        $this->assertStringNotContainsString('base64', $log);
    }
}
