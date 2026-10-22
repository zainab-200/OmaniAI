<?php

namespace App\Services\AI;

use App\Services\AI\Contracts\ChatProvider;
use App\Services\AI\Providers\KimiProvider;
use App\Services\AI\Providers\OllamaProvider;
use InvalidArgumentException;

/**
 * Builds the configured AI provider. Adding a provider = one new class + one
 * "match" arm + one entry in config/ai.php.
 */
class AiManager
{
    public function provider(?string $name = null): ChatProvider
    {
        $name ??= config('ai.default');
        $config = config("ai.providers.{$name}");

        if (! is_array($config)) {
            throw new InvalidArgumentException("AI provider [{$name}] is not configured.");
        }

        return match ($config['driver'] ?? null) {
            'kimi' => new KimiProvider($config),
            'ollama' => new OllamaProvider($config),
            default => throw new InvalidArgumentException("Unsupported AI driver for [{$name}]."),
        };
    }
}
