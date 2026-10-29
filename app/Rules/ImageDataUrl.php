<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * A pasted/uploaded image sent as a base64 data URL. The bytes are decoded and checked,
 * so the declared type can't lie: only real JPEG/PNG/WebP/GIF images within the size
 * and dimension limits pass. SVG is never accepted (it can carry scripts, and Kimi rejects it).
 */
class ImageDataUrl implements ValidationRule
{
    private const TYPES = [
        'image/jpeg' => IMAGETYPE_JPEG,
        'image/png' => IMAGETYPE_PNG,
        'image/webp' => IMAGETYPE_WEBP,
        'image/gif' => IMAGETYPE_GIF,
    ];

    private const MAX_SIDE = 4096;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! preg_match('#^data:(image/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$#', $value, $m)) {
            $fail(__('ai.image.invalid'));

            return;
        }

        $maxBytes = (int) config('ai.images.max_bytes');

        // Cheap check before decoding: base64 is 4/3 of the real size.
        if (strlen($m[2]) > (int) ceil($maxBytes * 4 / 3) + 4) {
            $fail(__('ai.image.too_large', ['mb' => round($maxBytes / 1048576, 1)]));

            return;
        }

        $bytes = base64_decode($m[2], true);
        $info = $bytes === false ? false : @getimagesizefromstring($bytes);

        if ($info === false || $info[2] !== self::TYPES[$m[1]]) {
            $fail(__('ai.image.invalid'));

            return;
        }

        if ($info[0] < 1 || $info[1] < 1 || $info[0] > self::MAX_SIDE || $info[1] > self::MAX_SIDE) {
            $fail(__('ai.image.too_big_dimensions', ['max' => self::MAX_SIDE]));
        }
    }
}
