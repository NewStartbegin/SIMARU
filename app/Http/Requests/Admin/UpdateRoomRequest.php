<?php

namespace App\Http\Requests\Admin;

use App\Models\Room;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRoomRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    public function rules(): array
    {
        $roomId = $this->route('room')->id;

        return [
            'kode' => ['required', 'string', 'max:30', Rule::unique('rooms', 'kode')->ignore($roomId)],
            'nama' => ['required', 'string', 'max:150'],
            'tipe' => ['required', Rule::in(Room::TIPE_LIST)],
            'lokasi' => ['required', 'string', 'max:150'],
            'kapasitas' => ['required', 'integer', 'min:1', 'max:1000'],
            'fasilitas' => ['nullable'],
            'foto' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_foto' => ['sometimes', 'boolean'],
            'status' => ['required', Rule::in([Room::STATUS_TERSEDIA, Room::STATUS_MAINTENANCE])],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'kode.required' => 'Kode ruangan wajib diisi.',
            'kode.unique' => 'Kode ruangan sudah digunakan ruangan lain.',
            'nama.required' => 'Nama ruangan wajib diisi.',
            'lokasi.required' => 'Lokasi/lantai wajib diisi.',
            'kapasitas.required' => 'Kapasitas wajib diisi.',
            'foto.image' => 'File foto harus berupa gambar.',
            'foto.max' => 'Ukuran foto maksimal 2 MB.',
        ];
    }
}
