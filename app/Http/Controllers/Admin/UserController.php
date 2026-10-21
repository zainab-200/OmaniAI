<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Admin-only user management. Routes are protected by the "admin" middleware.
 *
 * An admin can never suspend or change the role of their own account. Because
 * of that, the acting admin always stays an active admin, so the platform can
 * never be left without one.
 */
class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $search = trim($filters['search'] ?? '');

        $users = User::query()
            ->when($search !== '', function ($query) use ($search) {
                $like = '%'.addcslashes($search, '%_\\').'%';
                $query->where(fn ($q) => $q->where('name', 'like', $like)->orWhere('email', 'like', $like));
            })
            ->latest()
            ->paginate(20)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->value,
                'email_verified' => $user->email_verified_at !== null,
                'suspended' => $user->isSuspended(),
                'created_at' => $user->created_at?->toDateString(),
            ]);

        return Inertia::render('admin/users', [
            'users' => $users,
            'filters' => ['search' => $search],
            'roles' => array_column(UserRole::cases(), 'value'),
        ]);
    }

    public function suspend(Request $request, User $user): RedirectResponse
    {
        $this->ensureNotSelf($request, $user);

        $user->forceFill(['suspended_at' => now()])->save();
        $this->audit($request, 'suspended', $user);

        return back()->with('success', __('User suspended.'));
    }

    public function activate(Request $request, User $user): RedirectResponse
    {
        $this->ensureNotSelf($request, $user);

        $user->forceFill(['suspended_at' => null])->save();
        $this->audit($request, 'activated', $user);

        return back()->with('success', __('User activated.'));
    }

    public function updateRole(Request $request, User $user): RedirectResponse
    {
        $this->ensureNotSelf($request, $user);

        $validated = $request->validate([
            'role' => ['required', Rule::enum(UserRole::class)],
        ]);

        $user->forceFill(['role' => $validated['role']])->save();
        $this->audit($request, 'role_changed', $user, ['role' => $validated['role']]);

        return back()->with('success', __('Role updated.'));
    }

    private function ensureNotSelf(Request $request, User $user): void
    {
        abort_if($request->user()->is($user), 403, __('You cannot change your own account here.'));
    }

    private function audit(Request $request, string $action, User $user, array $extra = []): void
    {
        Log::info("admin.user.{$action}", [
            'admin_id' => $request->user()->id,
            'user_id' => $user->id,
            'ip' => $request->ip(),
            ...$extra,
        ]);
    }
}
