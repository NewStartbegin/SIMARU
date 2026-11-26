<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

class CreateAdminCommand extends Command
{
    protected $signature = 'app:create-admin';

    protected $description = 'Create an active SIMARU administrator account';

    public function handle(): int
    {
        if (User::where('role', 'admin')->where('is_active', true)->exists()
            && ! $this->confirm('An active Admin already exists. Create another Admin?', false)) {
            $this->info('No account was created.');

            return self::SUCCESS;
        }

        $name = trim((string) $this->ask('Full name'));
        while ($name === '') {
            $this->error('Name is required.');
            $name = trim((string) $this->ask('Full name'));
        }

        do {
            $email = strtolower(trim((string) $this->ask('Email address')));
            $validEmail = filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
            $emailExists = $validEmail && User::where('email', $email)->exists();

            if (! $validEmail) {
                $this->error('Enter a valid email address.');
            } elseif ($emailExists) {
                $this->error('That email address is already in use.');
            }
        } while (! $validEmail || $emailExists);

        do {
            $password = (string) $this->secret('Password (at least 10 characters, with upper, lower, and number)');
            $confirmation = (string) $this->secret('Confirm password');
            $validator = Validator::make([
                'password' => $password,
                'password_confirmation' => $confirmation,
            ], [
                'password' => ['required', 'confirmed', Password::min(10)->letters()->mixedCase()->numbers()],
            ], ['password.confirmed' => 'The password confirmation does not match.']);

            if ($validator->fails()) {
                foreach ($validator->errors()->all() as $error) {
                    $this->error($error);
                }
            }
        } while ($validator->fails());

        User::create([
            'name' => $name,
            'email' => $email,
            'password' => $password,
            'role' => 'admin',
            'is_active' => true,
        ]);

        $this->info("Active Admin account created for {$email}.");

        return self::SUCCESS;
    }
}
