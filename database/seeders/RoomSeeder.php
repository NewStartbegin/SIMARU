<?php

namespace Database\Seeders;

use App\Models\Room;
use Illuminate\Database\Seeder;

class RoomSeeder extends Seeder
{
    public const ROOM_CODES = [
        'IF-101',
        'IF-102',
        'IF-201',
        'LAB-RPL',
        'LAB-JARKOM',
        'LAB-AI',
        'RR-IF1',
        'RR-IF2',
    ];

    public function run(): void
    {
        $rooms = [
            [
                'kode' => 'IF-101',
                'nama' => 'Ruang Kelas IF-101',
                'tipe' => Room::TIPE_KELAS,
                'lokasi' => 'Gedung Informatika Lantai 1',
                'kapasitas' => 45,
                'fasilitas' => ['Proyektor', 'AC', 'Papan Tulis', 'Sound System', 'Wi-Fi'],
                'status' => Room::STATUS_TERSEDIA,
                'deskripsi' => 'Ruang kuliah reguler berkapasitas sedang dengan pencahayaan optimal.',
            ],
            [
                'kode' => 'IF-102',
                'nama' => 'Ruang Kelas IF-102',
                'tipe' => Room::TIPE_KELAS,
                'lokasi' => 'Gedung Informatika Lantai 1',
                'kapasitas' => 60,
                'fasilitas' => ['Proyektor', 'AC', 'Papan Tulis', 'Mikrofon', 'Wi-Fi'],
                'status' => Room::STATUS_TERSEDIA,
                'deskripsi' => 'Ruang kuliah besar untuk kelas paralel, kuliah tamu, dan seminar prodi.',
            ],
            [
                'kode' => 'IF-201',
                'nama' => 'Ruang Kelas IF-201',
                'tipe' => Room::TIPE_KELAS,
                'lokasi' => 'Gedung Informatika Lantai 2',
                'kapasitas' => 40,
                'fasilitas' => ['Proyektor', 'AC', 'Papan Tulis', 'Wi-Fi'],
                'status' => Room::STATUS_TERSEDIA,
                'deskripsi' => 'Ruang kelas untuk perkuliahan tatap muka dan asistensi.',
            ],
            [
                'kode' => 'LAB-RPL',
                'nama' => 'Laboratorium Rekayasa Perangkat Lunak',
                'tipe' => Room::TIPE_LAB,
                'lokasi' => 'Gedung Informatika Lantai 2',
                'kapasitas' => 35,
                'fasilitas' => ['35 PC Workstation', 'Proyektor', 'AC', 'Jaringan LAN', 'Wi-Fi', 'Papan Tulis'],
                'status' => Room::STATUS_TERSEDIA,
                'deskripsi' => 'Laboratorium praktikum pemrograman, pengembangan web, dan rekayasa perangkat lunak.',
            ],
            [
                'kode' => 'LAB-JARKOM',
                'nama' => 'Laboratorium Jaringan Komputer & Keamanan',
                'tipe' => Room::TIPE_LAB,
                'lokasi' => 'Gedung Informatika Lantai 3',
                'kapasitas' => 30,
                'fasilitas' => ['30 PC', 'Rack Switch & Router Cisco', 'Proyektor', 'AC', 'Papan Tulis'],
                'status' => Room::STATUS_TERSEDIA,
                'deskripsi' => 'Laboratorium praktikum jaringan komputer, sistem operasi, dan keamanan siber.',
            ],
            [
                'kode' => 'LAB-AI',
                'nama' => 'Laboratorium Kecerdasan Buatan & Data',
                'tipe' => Room::TIPE_LAB,
                'lokasi' => 'Gedung Informatika Lantai 3',
                'kapasitas' => 25,
                'fasilitas' => ['Workstation GPU', 'Smart TV 65"', 'AC', 'Wi-Fi', 'Papan Tulis'],
                'status' => Room::STATUS_MAINTENANCE,
                'deskripsi' => 'Sedang dalam pemeliharaan perangkat server GPU dan upgrade sistem pendingin.',
            ],
            [
                'kode' => 'RR-IF1',
                'nama' => 'Ruang Rapat Prodi Informatika',
                'tipe' => Room::TIPE_RUANG_RAPAT,
                'lokasi' => 'Gedung Informatika Lantai 2 (Sayap Barat)',
                'kapasitas' => 20,
                'fasilitas' => ['Smart TV 75"', 'Kamera Video Conference', 'AC', 'Meja Konferensi', 'Wi-Fi'],
                'status' => Room::STATUS_TERSEDIA,
                'deskripsi' => 'Ruang rapat dosen, sidang tugas akhir, dan rapat koordinasi prodi.',
            ],
            [
                'kode' => 'RR-IF2',
                'nama' => 'Ruang Sidang & Diskusi Informatika',
                'tipe' => Room::TIPE_RUANG_RAPAT,
                'lokasi' => 'Gedung Informatika Lantai 3 (Sayap Timur)',
                'kapasitas' => 15,
                'fasilitas' => ['Proyektor', 'AC', 'Papan Tulis Kaca', 'Wi-Fi'],
                'status' => Room::STATUS_TERSEDIA,
                'deskripsi' => 'Ruang khusus sidang proposal, sidang skripsi, dan diskusi kelompok riset.',
            ],
        ];

        foreach ($rooms as $room) {
            Room::firstOrCreate(['kode' => $room['kode']], $room);
        }
    }
}
