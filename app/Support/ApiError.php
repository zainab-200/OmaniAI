<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

/**
 * The single error shape of the OmaniAI API:
 *
 *   { "error": { "code": "machine_readable_code", "message": "Human text", "details": {...}? } }
 */
class ApiError
{
    /**
     * @param  array<string, mixed>|null  $details
     * @param  array<string, string>  $headers
     */
    public static function response(string $code, string $message, int $status, ?array $details = null, array $headers = []): JsonResponse
    {
        $error = ['code' => $code, 'message' => $message];

        if ($details !== null) {
            $error['details'] = $details;
        }

        return response()->json(['error' => $error], $status, $headers);
    }
}
