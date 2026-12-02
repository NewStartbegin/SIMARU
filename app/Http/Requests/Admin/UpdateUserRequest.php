<?php

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    public function rules(): array
    {
        $userId = $this->route('user')->id;

        return [
            'name' => ['required', 'string', 'max:255'],
            'nrp_nip' => ['required', 'string', 'max:50', Rule::unique('users', 'nrp_nip')->ignore($userId)],
            'email' => ['nullable', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($userId)],
            'role' => ['required', Rule::in([User::ROLE_ADMIN, User::ROLE_USER])],
            'kategori' => [
                Rule::requiredIf(fn () => $this->input('role') === User::ROLE_USER),
                'nullable',
                Rule::in(User::KATEGORI_LIST),
            ],
            'no_hp' => ['nullable', 'string', 'max:25'],
            'is_active' => ['required', 'boolean'],
            'must_change_password' => ['sometimes', 'boolean'],
            'password' => ['nullable', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap wajib diisi.',
            'nrp_nip.required' => 'NRP/NIM/NIP wajib diisi.',
            'nrp_nip.unique' => 'NRP/NIM/NIP sudah digunakan akun lain.',
            'email.email' => 'Format email tidak valid.',
            'email.unique' => 'Email sudah digunakan akun lain.',
            'kategori.required' => 'Kategori pengguna wajib dipilih untuk role User.',
        ];
    }
}
