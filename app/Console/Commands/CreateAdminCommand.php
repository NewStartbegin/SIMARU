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
        if (User::where('role', User::ROLE_ADMIN)->where('is_active', true)->exists()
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
            $nrpNip = trim((string) $this->ask('NRP/NIP'));
            $validNrp = $nrpNip !== '';
            $nrpExists = $validNrp && User::where('nrp_nip', $nrpNip)->exists();

            if (! $validNrp) {
                $this->error('NRP/NIP is required.');
            } elseif ($nrpExists) {
                $this->error('That NRP/NIP is already in use.');
            }
        } while (! $validNrp || $nrpExists);

        do {
            $email = strtolower(trim((string) $this->ask('Email address (optional, press Enter to skip)', '')));
            $validEmail = $email === '' || filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
            $emailExists = $email !== '' && $validEmail && User::where('email', $email)->exists();

            if (! $validEmail) {
                $this->error('Enter a valid email address.');
            } elseif ($emailExists) {
                $this->error('That email address is already in use.');
            }
        } while (! $validEmail || $emailExists);

        do {
            $password = (string) $this->secret('Password (at least 8 characters, with upper, lower, and number)');
            $confirmation = (string) $this->secret('Confirm password');
            $validator = Validator::make([
                'password' => $password,
                'password_confirmation' => $confirmation,
            ], [
                'password' => ['required', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()],
            ], ['password.confirmed' => 'The password confirmation does not match.']);

            if ($validator->fails()) {
                foreach ($validator->errors()->all() as $error) {
                    $this->error($error);
                }
            }
        } while ($validator->fails());

        User::create([
            'name' => $name,
            'nrp_nip' => $nrpNip,
            'email' => $email !== '' ? $email : null,
            'password' => $password,
            'role' => User::ROLE_ADMIN,
            'kategori' => User::KATEGORI_TENDIK,
            'is_active' => true,
            'must_change_password' => false,
        ]);

        $this->info("Active Admin account created for NRP/NIP {$nrpNip}.");

        return self::SUCCESS;
    }
}
