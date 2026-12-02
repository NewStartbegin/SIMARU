<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'nrp_nip' => (string) fake()->unique()->numerify('502523####'),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('Password123'),
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_MAHASISWA,
            'no_hp' => '08'.fake()->numerify('##########'),
            'is_active' => true,
            'must_change_password' => false,
            'remember_token' => Str::random(10),
        ];
    }

    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    public function admin(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_ADMIN,
            'kategori' => User::KATEGORI_TENDIK,
            'nrp_nip' => (string) fake()->unique()->numerify('1985########'),
        ]);
    }

    public function dosen(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_DOSEN,
            'nrp_nip' => (string) fake()->unique()->numerify('1978########'),
        ]);
    }

    public function tendik(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_TENDIK,
        ]);
    }

    public function organisasi(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_ORGANISASI,
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => ['is_active' => false]);
    }

    public function mustChangePassword(): static
    {
        return $this->state(fn (array $attributes) => ['must_change_password' => true]);
    }
}
