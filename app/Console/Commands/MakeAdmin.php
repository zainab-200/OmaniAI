<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Console\Command;

class MakeAdmin extends Command
{
    /**
     * @var string
     */
    protected $signature = 'omaniai:make-admin {email : Email of an existing user} {--revoke : Turn the admin back into a normal user}';

    /**
     * @var string
     */
    protected $description = 'Grant (or revoke with --revoke) the admin role for an existing OmaniAI user';

    public function handle(): int
    {
        $user = User::where('email', strtolower($this->argument('email')))->first();

        if (! $user) {
            $this->error('No user found with that email.');

            return self::FAILURE;
        }

        $role = $this->option('revoke') ? UserRole::User : UserRole::Admin;

        // forceFill: "role" is deliberately not mass-assignable.
        $user->forceFill(['role' => $role])->save();

        $this->info("{$user->email} is now: {$role->value}");

        return self::SUCCESS;
    }
}
