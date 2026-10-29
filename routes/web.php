<?php

use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\AssistantController;
use App\Http\Controllers\DeveloperController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\UsageLogController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::post('locale/{locale}', LocaleController::class)
    ->middleware('throttle:30,1')
    ->name('locale.update');

// Product areas require a verified email (needed before issuing API keys later).
Route::middleware(['auth', 'verified'])->group(function () {
    // The old dashboard page was removed; the name stays so sign-in and old links still land somewhere useful.
    Route::get('dashboard', fn () => redirect()->route('assistant'))->name('dashboard');

    Route::get('developers', DeveloperController::class)->name('developers');
    Route::get('usage', [UsageLogController::class, 'index'])->name('usage');

    Route::get('assistant', [AssistantController::class, 'show'])->name('assistant');
    Route::post('assistant/chat', [AssistantController::class, 'chat'])
        ->middleware('throttle:assistant')
        ->name('assistant.chat');
});

// Admin area: every route here returns 403 for non-admins.
Route::middleware(['auth', 'verified', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('users', [AdminUserController::class, 'index'])->name('users.index');
    Route::patch('users/{user}/suspend', [AdminUserController::class, 'suspend'])->name('users.suspend');
    Route::patch('users/{user}/activate', [AdminUserController::class, 'activate'])->name('users.activate');
    Route::patch('users/{user}/role', [AdminUserController::class, 'updateRole'])->name('users.role');
    Route::get('usage', [UsageLogController::class, 'admin'])->name('usage');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
