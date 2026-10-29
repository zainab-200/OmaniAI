<?php

namespace App\Services\AI\Providers;

use App\Services\AI\AiException;
use App\Services\AI\ChatMessage;
use App\Services\AI\ChatResult;
use App\Services\AI\Contracts\ChatProvider;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Moonshot Kimi (OpenAI-compatible Chat Completions API).
 *
 * Docs: https://platform.kimi.ai/docs/api/chat and /docs/api/models-overview
 * - temperature / top_p are fixed by Kimi and must NOT be sent.
 * - max_completion_tokens replaces the deprecated max_tokens.
 * - "thinking" is only accepted by kimi-k2.6 models.
 */
class KimiProvider implements ChatProvider
{
    private const MAX_COMPLETION_TOKENS_CEILING = 8192;

    /**
     * @param  array{base_url: string, api_key: ?string, model: string, thinking: ?string, max_completion_tokens: int, timeout: int}  $config
     */
    public function __construct(private readonly array $config) {}

    public function name(): string
    {
        return 'kimi';
    }

    public function model(): string
    {
        return $this->config['model'];
    }

    public function isConfigured(): bool
    {
        return filled($this->config['api_key'] ?? null);
    }

    /** kimi-k2.6 is a vision model (base64 images only): https://platform.kimi.ai/docs/guide/use-kimi-vision-model */
    public function supportsImages(): bool
    {
        return (bool) ($this->config['vision'] ?? false);
    }

    public function chat(#[\SensitiveParameter] array $messages): ChatResult
    {
        if (! $this->isConfigured()) {
            throw new AiException(AiException::NOT_CONFIGURED);
        }

        $payload = [
            'model' => $this->model(),
            'messages' => array_map(fn (ChatMessage $m) => $m->toArray(), $messages),
            'max_completion_tokens' => $this->maxCompletionTokens(),
        ];

        if (str_starts_with($this->model(), 'kimi-k2.6') && in_array($this->config['thinking'], ['enabled', 'disabled'], true)) {
            $payload['thinking'] = ['type' => $this->config['thinking']];
        }

        try {
            $response = Http::baseUrl(rtrim($this->config['base_url'], '/'))
                ->withToken($this->config['api_key'])
                ->acceptJson()
                ->timeout($this->config['timeout'])
                // One retry for network errors and Kimi server errors only (never for 4xx).
                ->retry(2, 500, fn ($e) => $e instanceof ConnectionException
                    || ($e instanceof RequestException && $e->response->serverError()), throw: false)
                ->post('/chat/completions', $payload);
        } catch (ConnectionException $e) {
            $reason = str_contains(strtolower($e->getMessage()), 'timed out') ? AiException::TIMEOUT : AiException::UNAVAILABLE;
            $this->logFailure($reason, null);

            throw new AiException($reason, 'Kimi connection failed');
        }

        if ($response->failed()) {
            $reason = match (true) {
                in_array($response->status(), [401, 403], true) => AiException::AUTH,
                $response->status() === 429 => AiException::RATE_LIMITED,
                $response->serverError() => AiException::UNAVAILABLE,
                default => AiException::BAD_REQUEST,
            };
            $this->logFailure($reason, $response);

            throw new AiException($reason, "Kimi HTTP {$response->status()}");
        }

        $content = trim((string) $response->json('choices.0.message.content', ''));

        if ($content === '') {
            $this->logFailure(AiException::EMPTY_REPLY, $response);

            throw new AiException(AiException::EMPTY_REPLY);
        }

        return new ChatResult(
            content: $content,
            model: (string) $response->json('model', $this->model()),
            promptTokens: $response->json('usage.prompt_tokens'),
            completionTokens: $response->json('usage.completion_tokens'),
            finishReason: $response->json('choices.0.finish_reason'),
        );
    }

    private function maxCompletionTokens(): int
    {
        return max(1, min((int) $this->config['max_completion_tokens'], self::MAX_COMPLETION_TOKENS_CEILING));
    }

    /** Logs status and Kimi's error type/code only — never the API key or the conversation. */
    private function logFailure(string $reason, ?Response $response): void
    {
        Log::warning('ai.kimi.failed', [
            'reason' => $reason,
            'status' => $response?->status(),
            'error_type' => $response?->json('error.type'),
            'error_code' => $response?->json('error.code'),
            'model' => $this->model(),
        ]);
    }
}
