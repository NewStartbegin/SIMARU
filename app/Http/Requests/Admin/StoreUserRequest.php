<?php

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'nrp_nip' => ['required', 'string', 'max:50', 'unique:users,nrp_nip'],
            'email' => ['nullable', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()],
            'role' => ['required', Rule::in([User::ROLE_ADMIN, User::ROLE_USER])],
            'kategori' => [
                Rule::requiredIf(fn () => $this->input('role') === User::ROLE_USER),
                'nullable',
                Rule::in(User::KATEGORI_LIST),
            ],
            'no_hp' => ['nullable', 'string', 'max:25'],
            'must_change_password' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap wajib diisi.',
            'nrp_nip.required' => 'NRP/NIM/NIP wajib diisi.',
            'nrp_nip.unique' => 'NRP/NIM/NIP sudah terdaftar.',
            'email.email' => 'Format email tidak valid.',
            'email.unique' => 'Email sudah terdaftar.',
            'password.required' => 'Password awal wajib diisi.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
            'kategori.required' => 'Kategori pengguna wajib dipilih untuk role User.',
        ];
    }
}
