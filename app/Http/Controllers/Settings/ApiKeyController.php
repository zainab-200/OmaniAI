<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Users manage their own API keys (Sanctum personal access tokens).
 *
 * The plain key is shown exactly once, in the response to the create request.
 * It is not put in the session or the database (only its SHA-256 hash is stored).
 */
class ApiKeyController extends Controller
{
    public function index(Request $request): Response
    {
        return $this->page($request->user());
    }

    public function store(Request $request): Response
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50'],
        ]);

        $user = $request->user();

        if ($user->tokens()->count() >= User::MAX_API_KEYS) {
            throw ValidationException::withMessages([
                'name' => __('api_keys.limit', ['max' => User::MAX_API_KEYS]),
            ]);
        }

        $newToken = $user->createToken($validated['name'], ['ai:chat']);
        $newToken->accessToken->forceFill(['last_four' => substr($newToken->plainTextToken, -4)])->save();

        Log::info('api_key.created', ['user_id' => $user->id, 'api_key_id' => $newToken->accessToken->id]);

        return $this->page($user, $newToken->plainTextToken);
    }

    public function destroy(Request $request, int $apiKey): RedirectResponse
    {
        $user = $request->user();

        // Scoped to the current user: another user's key id simply returns 404.
        $token = $user->tokens()->whereKey($apiKey)->firstOrFail();
        $token->delete();

        Log::info('api_key.revoked', ['user_id' => $user->id, 'api_key_id' => $apiKey]);

        return to_route('api-keys.index')->with('success', __('api_keys.revoked'));
    }

    private function page(User $user, ?string $newKey = null): Response
    {
        return Inertia::render('settings/api-keys', [
            'keys' => $user->tokens()->latest()->get()->map(fn (PersonalAccessToken $token) => [
                'id' => $token->id,
                'name' => $token->name,
                'last_four' => $token->last_four,
                'created_at' => $token->created_at?->toDateString(),
                'last_used_at' => $token->last_used_at?->toDateTimeString(),
            ]),
            'maxKeys' => User::MAX_API_KEYS,
            'newKey' => $newKey,
            'endpoint' => url('/api/v1/ai/chat'),
            'perMinute' => (int) config('ai.api_rate_limit_per_minute'),
        ]);
    }
}
