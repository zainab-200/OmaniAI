<?php

return [

    'errors' => [
        'not_configured' => 'The text assistant is not set up yet. Please try again later.',
        'auth' => 'The AI service is temporarily unavailable. Please try again later.',
        'rate_limited' => 'The AI service is busy right now. Please try again in a moment.',
        'timeout' => 'The AI service took too long to answer. Please try again.',
        'unavailable' => 'The AI service is temporarily unavailable. Please try again later.',
        'bad_request' => 'The request could not be processed. Please try again.',
        'empty_reply' => 'The AI service returned an empty reply. Please try again.',
        'search_blocked' => 'The web search service refused this search. Try rephrasing your question, or turn off web search.',
        'fetch_blocked' => 'The linked page could not be opened. Try another link.',
        'search_unavailable' => 'Web search is temporarily unavailable. Try again later, or turn off web search.',
        'too_fast' => 'You are sending messages too quickly. Please wait a minute.',
        'daily_limit' => 'You have reached today\'s limit of :limit requests. Please try again tomorrow.',
    ],

    'attributes' => [
        'message' => 'message',
        'task' => 'mode',
        'history' => 'conversation',
    ],

];
