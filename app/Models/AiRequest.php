<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Usage log for one AI request (no message content is stored).
 */
class AiRequest extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'api_key_id',
        'channel',
        'task',
        'provider',
        'model',
        'status',
        'error_type',
        'prompt_tokens',
        'completion_tokens',
        'latency_ms',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Requests a user has made today (counts toward the daily limit). */
    public static function countTodayFor(User $user): int
    {
        return static::where('user_id', $user->id)
            ->where('created_at', '>=', now()->startOfDay())
            ->count();
    }
}
