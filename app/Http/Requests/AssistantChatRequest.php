<?php

namespace App\Http\Requests;

use App\Rules\ImageDataUrl;
use App\Services\AI\AssistantTask;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AssistantChatRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Route middleware already requires an active, verified user.
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $maxChars = config('ai.max_message_chars');

        return [
            'task' => ['required', Rule::enum(AssistantTask::class)],
            // A message may be just an image; otherwise text is required.
            'message' => ['required_without:image', 'nullable', 'string', 'max:'.$maxChars],
            'history' => ['sometimes', 'array', 'max:'.config('ai.max_history_messages')],
            'history.*.role' => ['required', Rule::in(['user', 'assistant'])],
            'history.*.content' => ['required', 'string', 'max:'.$maxChars],
            'web_search' => ['sometimes', 'boolean'],
            'image' => ['sometimes', 'nullable', 'string', new ImageDataUrl],
        ];
    }

    /** Same wording as a plain "required" message: the image alternative is shown in the UI. */
    public function messages(): array
    {
        return ['message.required_without' => __('validation.required')];
    }

    public function attributes(): array
    {
        return [
            'message' => __('ai.attributes.message'),
            'task' => __('ai.attributes.task'),
            'history' => __('ai.attributes.history'),
            'image' => __('ai.attributes.image'),
        ];
    }
}
