<?php

namespace Database\Seeders;

use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Notification;
use App\Models\Room;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Akun Admin & Jadwal Kuliah
        $admin = User::create([
            'name' => 'Administrator Prodi Informatika',
            'nrp_nip' => 'ADMIN001',
            'email' => 'admin.if@simaru.ac.id',
            'password' => Hash::make('Admin12345'),
            'role' => User::ROLE_ADMIN,
            'kategori' => User::KATEGORI_TENDIK,
            'no_hp' => '081234567890',
            'is_active' => true,
            'must_change_password' => false,
        ]);

        $jadwalKuliah = User::create([
            'name' => 'Jadwal Kuliah Prodi Informatika',
            'nrp_nip' => 'JADWAL-IF',
            'email' => 'jadwal.if@simaru.ac.id',
            'password' => Hash::make('Jadwal12345'),
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_TENDIK,
            'no_hp' => '081200000001',
            'is_active' => true,
            'must_change_password' => false,
        ]);

        // 2. Akun Dosen (dapat dipilih sebagai Dosen PJ)
        $dosen1 = User::create([
            'name' => 'Dr. Budi Santoso, M.Kom.',
            'nrp_nip' => '197805122005011001',
            'email' => 'budi.santoso@simaru.ac.id',
            'password' => Hash::make('Dosen12345'),
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_DOSEN,
            'no_hp' => '081233445566',
            'is_active' => true,
            'must_change_password' => false,
        ]);

        $dosen2 = User::create([
            'name' => 'Siti Rahmawati, S.Kom., M.T.',
            'nrp_nip' => '198309182010122002',
            'email' => 'siti.rahmawati@simaru.ac.id',
            'password' => Hash::make('Dosen12345'),
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_DOSEN,
            'no_hp' => '081299887766',
            'is_active' => true,
            'must_change_password' => false,
        ]);

        $dosen3 = User::create([
            'name' => 'Ahmad Fauzi, M.Sc.',
            'nrp_nip' => '198902142015041003',
            'email' => 'ahmad.fauzi@simaru.ac.id',
            'password' => Hash::make('Dosen12345'),
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_DOSEN,
            'no_hp' => '081377665544',
            'is_active' => true,
            'must_change_password' => false,
        ]);

        // 3. Akun Mahasiswa, Tendik, Organisasi
        $mhs1 = User::create([
            'name' => 'Rizky Pratama',
            'nrp_nip' => '5025231001',
            'email' => 'rizky.pratama@mhs.simaru.ac.id',
            'password' => Hash::make('Mahasiswa123'),
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_MAHASISWA,
            'no_hp' => '085611223344',
            'is_active' => true,
            'must_change_password' => false,
        ]);

        $mhsBaru = User::create([
            'name' => 'Nadia Putri (Login Pertama)',
            'nrp_nip' => '5025231002',
            'email' => 'nadia.putri@mhs.simaru.ac.id',
            'password' => Hash::make('Simaru1234'),
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_MAHASISWA,
            'no_hp' => '085622334455',
            'is_active' => true,
            'must_change_password' => true,
        ]);

        $tendik = User::create([
            'name' => 'Dedi Kurniawan',
            'nrp_nip' => '199001052018011005',
            'email' => 'dedi.kurniawan@simaru.ac.id',
            'password' => Hash::make('Tendik12345'),
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_TENDIK,
            'no_hp' => '081255443322',
            'is_active' => true,
            'must_change_password' => false,
        ]);

        $hima = User::create([
            'name' => 'Himpunan Mahasiswa Informatika (HIMA IF)',
            'nrp_nip' => 'ORG-HIMAIF',
            'email' => 'hima.if@simaru.ac.id',
            'password' => Hash::make('Himaif12345'),
            'role' => User::ROLE_USER,
            'kategori' => User::KATEGORI_ORGANISASI,
            'no_hp' => '081344556677',
            'is_active' => true,
            'must_change_password' => false,
        ]);

        // 4. Data Ruangan Prodi Informatika
        $roomsData = [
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

        $rooms = [];
        foreach ($roomsData as $item) {
            $rooms[$item['kode']] = Room::create($item);
        }

        // 5. Sample Peminjaman (mencakup berbagai status + jadwal kuliah)
        $today = Carbon::today();

        // Jadwal kuliah hari ini (Disetujui langsung oleh admin)
        Booking::create([
            'user_id' => $jadwalKuliah->id,
            'room_id' => $rooms['IF-101']->id,
            'dosen_pj_id' => $dosen1->id,
            'tanggal' => $today->copy()->format('Y-m-d'),
            'jam_mulai' => '08:00:00',
            'jam_selesai' => '10:30:00',
            'keperluan' => 'Jadwal Kuliah: Pemrograman Web Lanjut (Kelas A)',
            'jumlah_peserta' => 40,
            'status' => Booking::STATUS_DISETUJUI,
            'catatan_admin' => 'Blok jadwal kuliah semester berjalan.',
            'approved_by' => $admin->id,
            'approved_at' => now()->subDays(5),
        ]);

        // Peminjaman disetujui besok oleh Mahasiswa
        $bApproved = Booking::create([
            'user_id' => $mhs1->id,
            'room_id' => $rooms['LAB-RPL']->id,
            'dosen_pj_id' => $dosen1->id,
            'tanggal' => $today->copy()->addDays(1)->format('Y-m-d'),
            'jam_mulai' => '13:00:00',
            'jam_selesai' => '15:00:00',
            'keperluan' => 'Asistensi Praktikum Rekayasa Perangkat Lunak',
            'jumlah_peserta' => 28,
            'status' => Booking::STATUS_DISETUJUI,
            'catatan_admin' => 'Disetujui. Harap pastikan seluruh PC dimatikan setelah selesai.',
            'approved_by' => $admin->id,
            'approved_at' => now()->subDay(),
        ]);

        // Peminjaman menunggu persetujuan oleh HIMA IF
        $bPending1 = Booking::create([
            'user_id' => $hima->id,
            'room_id' => $rooms['IF-102']->id,
            'dosen_pj_id' => $dosen2->id,
            'tanggal' => $today->copy()->addDays(2)->format('Y-m-d'),
            'jam_mulai' => '09:00:00',
            'jam_selesai' => '12:00:00',
            'keperluan' => 'Workshop UI/UX & Front-End Development HIMA IF',
            'jumlah_peserta' => 50,
            'status' => Booking::STATUS_MENUNGGU,
        ]);

        // Peminjaman menunggu persetujuan oleh Dosen
        Booking::create([
            'user_id' => $dosen2->id,
            'room_id' => $rooms['RR-IF1']->id,
            'dosen_pj_id' => null,
            'tanggal' => $today->copy()->addDays(3)->format('Y-m-d'),
            'jam_mulai' => '10:00:00',
            'jam_selesai' => '12:00:00',
            'keperluan' => 'Rapat Evaluasi Kurikulum OBE Prodi Informatika',
            'jumlah_peserta' => 16,
            'status' => Booking::STATUS_MENUNGGU,
        ]);

        // Peminjaman menunggu oleh Mahasiswa
        Booking::create([
            'user_id' => $mhs1->id,
            'room_id' => $rooms['RR-IF2']->id,
            'dosen_pj_id' => $dosen3->id,
            'tanggal' => $today->copy()->addDays(4)->format('Y-m-d'),
            'jam_mulai' => '14:00:00',
            'jam_selesai' => '16:00:00',
            'keperluan' => 'Bimbingan & Simulasi Presentasi Tugas Akhir',
            'jumlah_peserta' => 8,
            'status' => Booking::STATUS_MENUNGGU,
        ]);

        // Peminjaman sudah selesai (kemarin)
        Booking::create([
            'user_id' => $tendik->id,
            'room_id' => $rooms['RR-IF1']->id,
            'dosen_pj_id' => null,
            'tanggal' => $today->copy()->subDays(2)->format('Y-m-d'),
            'jam_mulai' => '09:00:00',
            'jam_selesai' => '11:00:00',
            'keperluan' => 'Koordinasi Administrasi Akreditasi Prodi',
            'jumlah_peserta' => 12,
            'status' => Booking::STATUS_SELESAI,
            'catatan_admin' => 'Disetujui.',
            'approved_by' => $admin->id,
            'approved_at' => now()->subDays(4),
        ]);

        Booking::create([
            'user_id' => $dosen1->id,
            'room_id' => $rooms['LAB-JARKOM']->id,
            'dosen_pj_id' => null,
            'tanggal' => $today->copy()->subDays(3)->format('Y-m-d'),
            'jam_mulai' => '13:00:00',
            'jam_selesai' => '16:00:00',
            'keperluan' => 'Ujian Praktikum Jaringan Komputer',
            'jumlah_peserta' => 25,
            'status' => Booking::STATUS_SELESAI,
            'catatan_admin' => 'Disetujui.',
            'approved_by' => $admin->id,
            'approved_at' => now()->subDays(5),
        ]);

        // Peminjaman ditolak
        $bRejected = Booking::create([
            'user_id' => $mhs1->id,
            'room_id' => $rooms['IF-101']->id,
            'dosen_pj_id' => $dosen2->id,
            'tanggal' => $today->copy()->subDays(1)->format('Y-m-d'),
            'jam_mulai' => '10:00:00',
            'jam_selesai' => '12:00:00',
            'keperluan' => 'Rapat Kepanitiaan Internal',
            'jumlah_peserta' => 30,
            'status' => Booking::STATUS_DITOLAK,
            'catatan_admin' => 'Ruangan digunakan untuk jadwal ujian susulan prodi.',
            'approved_by' => $admin->id,
            'approved_at' => now()->subDays(2),
        ]);

        // 6. Notifikasi Awal
        Notification::sendTo(
            $mhs1->id,
            'Peminjaman Disetujui',
            "Pengajuan peminjaman Laboratorium Rekayasa Perangkat Lunak pada {$bApproved->tanggal->format('d/m/Y')} (13:00–15:00) telah disetujui.",
            $bApproved->id
        );

        Notification::sendTo(
            $mhs1->id,
            'Peminjaman Ditolak',
            "Pengajuan peminjaman Ruang Kelas IF-101 pada {$bRejected->tanggal->format('d/m/Y')} ditolak. Catatan: Ruangan digunakan untuk jadwal ujian susulan prodi.",
            $bRejected->id
        );

        Notification::sendTo(
            $admin->id,
            'Pengajuan Peminjaman Baru',
            "Himpunan Mahasiswa Informatika (HIMA IF) mengajukan peminjaman Ruang Kelas IF-102 pada {$bPending1->tanggal->format('d/m/Y')} (09:00–12:00).",
            $bPending1->id
        );

        // 7. Log Aktivitas Awal
        ActivityLog::create([
            'user_id' => $admin->id,
            'aksi' => 'seed_system',
            'keterangan' => 'Inisialisasi data awal akun, ruangan, dan peminjaman SIMARU Prodi Informatika.',
            'ip_address' => '127.0.0.1',
            'created_at' => now()->subDay(),
        ]);

        ActivityLog::create([
            'user_id' => $admin->id,
            'aksi' => 'approve_booking',
            'keterangan' => "Menyetujui peminjaman #{$bApproved->id} ({$rooms['LAB-RPL']->kode}) oleh {$mhs1->name}.",
            'ip_address' => '127.0.0.1',
            'created_at' => now()->subHours(6),
        ]);
    }
}
