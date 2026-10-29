<?php

namespace App\Services\AI\Providers;

use App\Services\AI\AiException;
use App\Services\AI\ChatMessage;
use App\Services\AI\ChatResult;
use App\Services\AI\Contracts\ChatProvider;
use App\Services\AI\Support\ExecutionTimeLimit;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Self-hosted open-weight model served by Ollama (native chat API).
 *
 * Docs: https://docs.ollama.com/api/chat and https://docs.ollama.com/capabilities/thinking
 * - POST {base_url}/api/chat with "stream": false returns one JSON reply.
 * - options.num_predict caps the reply length; done_reason "length" means it was cut.
 * - "think": false asks reasoning models (e.g. Qwen3) not to think; any reasoning
 *   comes back in message.thinking, which is never shown to users.
 * - Ollama itself has NO authentication: keep it on 127.0.0.1 or a private network.
 *   "api_key" is only for a reverse proxy placed in front of it (Bearer token).
 */
class OllamaProvider implements ChatProvider
{
    private const MAX_COMPLETION_TOKENS_CEILING = 8192;

    /** Extra seconds PHP is allowed beyond the HTTP timeout, to log and answer cleanly. */
    private const PHP_TIME_LIMIT_MARGIN = 15;

    private readonly ExecutionTimeLimit $timeLimit;

    /**
     * @param  array{base_url: ?string, api_key: ?string, model: ?string, think: bool|string|null, max_completion_tokens: int, num_ctx: int, keep_alive: ?string, timeout: int}  $config
     */
    public function __construct(private readonly array $config, ?ExecutionTimeLimit $timeLimit = null)
    {
        $this->timeLimit = $timeLimit ?? new ExecutionTimeLimit;
    }

    public function name(): string
    {
        return 'ollama';
    }

    public function model(): string
    {
        return (string) ($this->config['model'] ?? '');
    }

    /** No key is needed for a local model: an endpoint and a model name are enough. */
    public function isConfigured(): bool
    {
        return filled($this->config['base_url'] ?? null) && filled($this->config['model'] ?? null);
    }

    /** The default model (qwen3) reads text only, and images are not wired for Ollama's API yet. */
    public function supportsImages(): bool
    {
        return false;
    }

    public function chat(#[\SensitiveParameter] array $messages): ChatResult
    {
        if (! $this->isConfigured()) {
            throw new AiException(AiException::NOT_CONFIGURED);
        }

        $payload = [
            'model' => $this->model(),
            'messages' => array_map(fn (ChatMessage $m) => $m->toArray(), $messages),
            'stream' => false,
            'options' => [
                'num_predict' => $this->maxCompletionTokens(),
                'num_ctx' => max(512, (int) $this->config['num_ctx']),
            ],
        ];

        $think = $this->think();
        if ($think !== null) {
            $payload['think'] = $think;
        }

        if (filled($this->config['keep_alive'] ?? null)) {
            $payload['keep_alive'] = $this->config['keep_alive'];
        }

        $request = Http::baseUrl(rtrim((string) $this->config['base_url'], '/'))
            ->acceptJson()
            ->timeout($this->config['timeout']);

        if (filled($this->config['api_key'] ?? null)) {
            $request = $request->withToken($this->config['api_key']);
        }

        try {
            // No retry: a local model handles one request at a time, and retrying a
            // slow generation would only double the wait. PHP's own time limit is
            // raised for this call only, so the HTTP timeout (not a fatal error) ends it.
            $response = $this->timeLimit->extendFor(
                $this->config['timeout'] + self::PHP_TIME_LIMIT_MARGIN,
                fn () => $request->post('/api/chat', $payload),
            );
        } catch (ConnectionException $e) {
            $reason = str_contains(strtolower($e->getMessage()), 'timed out') ? AiException::TIMEOUT : AiException::UNAVAILABLE;
            $this->logFailure($reason, null);

            throw new AiException($reason, 'Ollama connection failed');
        }

        if ($response->failed()) {
            $reason = match (true) {
                in_array($response->status(), [401, 403], true) => AiException::AUTH,
                $response->status() === 429 => AiException::RATE_LIMITED,
                // 404 = model not pulled on the server; 5xx = e.g. not enough memory to load it.
                $response->status() === 404, $response->serverError() => AiException::UNAVAILABLE,
                default => AiException::BAD_REQUEST,
            };
            $this->logFailure($reason, $response);

            throw new AiException($reason, "Ollama HTTP {$response->status()}");
        }

        $content = $this->stripThinking((string) $response->json('message.content', ''));

        if ($content === '') {
            $this->logFailure(AiException::EMPTY_REPLY, $response);

            throw new AiException(AiException::EMPTY_REPLY);
        }

        return new ChatResult(
            content: $content,
            model: (string) $response->json('model', $this->model()),
            promptTokens: $response->json('prompt_eval_count'),
            completionTokens: $response->json('eval_count'),
            finishReason: $response->json('done_reason'),
        );
    }

    /**
     * Laravel's env() turns OLLAMA_THINK=false/true into real booleans, while the
     * config default is the string "false", so accept both. Anything else (empty,
     * null, unknown) means "do not send the field" and keeps the model's default.
     */
    private function think(): ?bool
    {
        $value = $this->config['think'] ?? null;

        if (is_bool($value)) {
            return $value;
        }

        return match (strtolower(trim((string) $value))) {
            'true' => true,
            'false' => false,
            default => null,
        };
    }

    private function maxCompletionTokens(): int
    {
        return max(1, min((int) $this->config['max_completion_tokens'], self::MAX_COMPLETION_TOKENS_CEILING));
    }

    /** Safety net: older Ollama versions may leave <think>…</think> inside the content. */
    private function stripThinking(string $content): string
    {
        return trim((string) preg_replace('/<think>.*?<\/think>/s', '', $content));
    }

    /**
     * Logs the status only. Ollama's own error text is NOT logged: it can repeat
     * parts of the prompt, and the conversation must never reach the log.
     */
    private function logFailure(string $reason, ?Response $response): void
    {
        Log::warning('ai.ollama.failed', [
            'reason' => $reason,
            'status' => $response?->status(),
            'model' => $this->model(),
        ]);
    }
}
