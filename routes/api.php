<?php

use App\Http\Controllers\Api\V1\ChatController;
use App\Http\Controllers\Api\V1\UsageController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| OmaniAI public API (v1) — all routes are under /api/v1
|--------------------------------------------------------------------------
|
| Authentication: "Authorization: Bearer omni_..." (Sanctum personal access
| token). Keys are created by users in Settings → API keys.
|
*/

Route::prefix('v1')
    ->middleware(['auth:sanctum', 'api.active', 'abilities:ai:chat', 'throttle:api-key'])
    ->group(function () {
        Route::post('ai/chat', ChatController::class)->name('api.v1.ai.chat');
        Route::get('usage', UsageController::class)->name('api.v1.usage');
    });
