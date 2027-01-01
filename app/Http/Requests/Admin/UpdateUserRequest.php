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
            'password' => ['nullable', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.string' => 'Nama lengkap harus berupa teks.',
            'name.max' => 'Nama lengkap maksimal :max karakter.',
            'nrp_nip.required' => 'NRP/NIM/NIP wajib diisi.',
            'nrp_nip.string' => 'NRP/NIM/NIP harus berupa teks.',
            'nrp_nip.max' => 'NRP/NIM/NIP maksimal :max karakter.',
            'nrp_nip.unique' => 'NRP/NIM/NIP sudah digunakan akun lain.',
            'email.string' => 'Email harus berupa teks.',
            'email.email' => 'Format email tidak valid.',
            'email.max' => 'Email maksimal :max karakter.',
            'email.unique' => 'Email sudah digunakan akun lain.',
            'role.required' => 'Role sistem wajib dipilih.',
            'role.in' => 'Role sistem yang dipilih tidak valid.',
            'kategori.required' => 'Kategori pengguna wajib dipilih untuk role User.',
            'kategori.in' => 'Kategori pengguna yang dipilih tidak valid.',
            'no_hp.string' => 'Nomor HP / WhatsApp harus berupa teks.',
            'no_hp.max' => 'Nomor HP / WhatsApp maksimal :max karakter.',
            'is_active.required' => 'Status akun wajib ditentukan.',
            'is_active.boolean' => 'Status akun tidak valid.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
            'password.min' => 'Password minimal :min karakter.',
            'password.letters' => 'Password harus mengandung setidaknya satu huruf.',
            'password.mixed' => 'Password harus mengandung huruf besar dan huruf kecil.',
            'password.numbers' => 'Password harus mengandung setidaknya satu angka.',
        ];
    }
}
