<?php

namespace App\Http\Controllers;

use App\Models\AiRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Usage logs. Only metadata is stored or shown (user, key, time, tokens,
 * status, latency) — never the text of a request or a reply.
 */
class UsageLogController extends Controller
{
    /** The signed-in user's own requests (website + API). */
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'channel' => ['nullable', Rule::in(['web', 'api'])],
            'status' => ['nullable', Rule::in(['success', 'error'])],
        ]);

        $user = $request->user();
        $own = AiRequest::where('user_id', $user->id);

        $logs = (clone $own)
            ->when($filters['channel'] ?? null, fn ($q, $channel) => $q->where('channel', $channel))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->latest('id')
            ->paginate(25)
            ->withQueryString();

        // Key names for the ids on this page; revoked keys simply have no name any more.
        $keyNames = PersonalAccessToken::whereIn('id', $logs->pluck('api_key_id')->filter()->unique())
            ->where('tokenable_id', $user->id)
            ->where('tokenable_type', User::class)
            ->pluck('name', 'id');

        $logs->through(fn (AiRequest $log) => [
            'id' => $log->id,
            'created_at' => $log->created_at?->toDateTimeString(),
            'channel' => $log->channel,
            'api_key_id' => $log->api_key_id,
            'api_key_name' => $log->api_key_id ? ($keyNames[$log->api_key_id] ?? null) : null,
            'task' => $log->task,
            'model' => $log->model,
            'status' => $log->status,
            'error_type' => $log->error_type,
            'prompt_tokens' => $log->prompt_tokens,
            'completion_tokens' => $log->completion_tokens,
            'latency_ms' => $log->latency_ms,
        ]);

        return Inertia::render('usage', [
            'logs' => $logs,
            'filters' => ['channel' => $filters['channel'] ?? null, 'status' => $filters['status'] ?? null],
            'summary' => [
                'today' => $this->totals((clone $own)->where('created_at', '>=', now()->startOfDay())),
                'week' => $this->totals((clone $own)->where('created_at', '>=', now()->subDays(6)->startOfDay())),
            ],
        ]);
    }

    /** Admin overview: per-user totals for the last 7 days. */
    public function admin(): Response
    {
        $since = now()->subDays(6)->startOfDay();

        $rows = AiRequest::query()
            ->where('ai_requests.created_at', '>=', $since)
            ->join('users', 'users.id', '=', 'ai_requests.user_id')
            ->groupBy('ai_requests.user_id', 'users.name', 'users.email')
            ->selectRaw('ai_requests.user_id, users.name, users.email, COUNT(*) as requests')
            ->selectRaw("SUM(CASE WHEN ai_requests.status = 'error' THEN 1 ELSE 0 END) as errors")
            ->selectRaw("SUM(CASE WHEN ai_requests.channel = 'api' THEN 1 ELSE 0 END) as api_requests")
            ->selectRaw('COALESCE(SUM(ai_requests.prompt_tokens), 0) + COALESCE(SUM(ai_requests.completion_tokens), 0) as tokens')
            ->selectRaw('MAX(ai_requests.created_at) as last_request_at')
            ->orderByDesc('requests')
            ->paginate(25)
            ->through(fn ($row) => [
                'user_id' => $row->user_id,
                'name' => $row->name,
                'email' => $row->email,
                'requests' => (int) $row->requests,
                'errors' => (int) $row->errors,
                'api_requests' => (int) $row->api_requests,
                'tokens' => (int) $row->tokens,
                'last_request_at' => $row->last_request_at ? (string) $row->last_request_at : null,
            ]);

        return Inertia::render('admin/usage', [
            'rows' => $rows,
            'summary' => [
                'today' => $this->totals(AiRequest::where('created_at', '>=', now()->startOfDay())),
                'week' => $this->totals(AiRequest::where('created_at', '>=', $since)),
            ],
        ]);
    }

    /**
     * @return array{requests: int, errors: int, tokens: int, avg_latency_ms: int|null}
     */
    private function totals($query): array
    {
        $row = $query->selectRaw("COUNT(*) as requests, SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as errors")
            ->selectRaw('COALESCE(SUM(prompt_tokens), 0) + COALESCE(SUM(completion_tokens), 0) as tokens, AVG(latency_ms) as avg_latency')
            ->first();

        return [
            'requests' => (int) $row->requests,
            'errors' => (int) $row->errors,
            'tokens' => (int) $row->tokens,
            'avg_latency_ms' => $row->avg_latency !== null ? (int) round($row->avg_latency) : null,
        ];
    }
}
