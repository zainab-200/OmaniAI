<?php

return [

    'errors' => [
        'unauthenticated' => 'Missing, invalid or revoked API key. Send it as "Authorization: Bearer <key>".',
        'forbidden' => 'This API key is not allowed to perform this action.',
        'account_inactive' => 'The account that owns this API key is suspended or has not verified its email.',
        'validation_failed' => 'The request data is invalid.',
        'not_found' => 'This endpoint does not exist.',
        'method_not_allowed' => 'This HTTP method is not supported for this endpoint.',
        'rate_limited' => 'Too many requests for this API key. Please slow down and retry later.',
        'internal_error' => 'Something went wrong on our side. Please try again later.',
    ],

];
