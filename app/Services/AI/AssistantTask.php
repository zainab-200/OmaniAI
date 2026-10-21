<?php

namespace App\Services\AI;

/**
 * The text-assistant modes. System prompts live on the server so users cannot
 * change them.
 */
enum AssistantTask: string
{
    case Chat = 'chat';
    case Summarize = 'summarize';
    case Write = 'write';

    public function systemPrompt(string $locale): string
    {
        $language = $locale === 'ar' ? 'Arabic' : 'English';

        $base = 'You are the OmaniAI text assistant. Always reply in the same language the user writes in; '
            ."if that is unclear, reply in {$language}. Be accurate, clear and concise, and say so when you are not sure. "
            .'You cannot browse the internet or open files or links.';

        return $base.' '.match ($this) {
            self::Chat => 'Answer the user\'s questions helpfully.',
            self::Summarize => 'Summarize the text the user provides: start with a one or two sentence overview, '
                .'then list the key points. Do not add information that is not in the text.',
            self::Write => 'Help the user write content such as emails, posts, articles or messages. Follow the requested '
                .'tone and length; if details are missing, make sensible assumptions and mention them briefly.',
        };
    }
}
