<?php

namespace App\Http\Requests\Api\V1;

use App\Services\AI\AssistantTask;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ChatRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // auth:sanctum + api.active already ran.
    }

    /**
     * Same limits as the website assistant; "task" is optional here (default: chat).
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $maxChars = config('ai.max_message_chars');

        return [
            'task' => ['sometimes', Rule::enum(AssistantTask::class)],
            'message' => ['required', 'string', 'max:'.$maxChars],
            'history' => ['sometimes', 'array', 'max:'.config('ai.max_history_messages')],
            'history.*.role' => ['required', Rule::in(['user', 'assistant'])],
            'history.*.content' => ['required', 'string', 'max:'.$maxChars],
        ];
    }
}
