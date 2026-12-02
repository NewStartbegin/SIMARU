# PRD — SIMARU
**Sistem Informasi Peminjaman Ruangan Prodi Informatika**

| | |
|---|---|
| Versi | 1.0 (sesuai implementasi saat ini) |
| Tanggal | 26 November 2026 |
| Status | Implementasi inti selesai; tahap pengujian UAT & rilis |
| Stack | Laravel 12, Inertia.js 2, React 19, TypeScript, Tailwind CSS 4, MySQL, DomPDF |

---

## 1. Latar Belakang & Masalah
Peminjaman ruang kelas, laboratorium, dan ruang rapat Prodi Informatika umumnya dilakukan manual (chat/kertas), sehingga:
- Jadwal sering **bentrok** dan sulit dilihat secara terpusat.
- Tidak ada **jejak persetujuan** dan status yang jelas bagi peminjam.
- Pelaporan penggunaan ruangan untuk evaluasi/akreditasi memakan waktu.

## 2. Tujuan
1. Memusatkan pengajuan, persetujuan, dan jadwal peminjaman ruangan dalam satu sistem.
2. Mencegah bentrok jadwal dan pelanggaran aturan (kapasitas, maintenance, durasi) secara otomatis.
3. Memberi transparansi status dan notifikasi kepada peminjam.
4. Menyediakan laporan penggunaan ruangan (PDF/Excel) untuk Admin.

**Metrik keberhasilan (target)**
| Metrik | Target |
|---|---|
| Peminjaman bentrok pada status disetujui | 0 |
| Waktu rata-rata pengajuan diproses admin | < 1 hari kerja |
| Pengajuan yang berakhir kedaluwarsa | < 5% |
| Waktu pembuatan laporan bulanan | < 1 menit |

## 3. Ruang Lingkup
**Dalam lingkup:** autentikasi, manajemen user/ruangan/peminjaman, kalender, notifikasi in-app, laporan & ekspor, log aktivitas.
**Di luar lingkup (v1):** registrasi mandiri, persetujuan berjenjang, QR check-in, notifikasi email/WhatsApp, peminjaman berulang, peminjaman peralatan.

## 4. Pengguna & Hak Akses
Hanya dua role; kategori hanya label informasi.

| Fitur | Admin | User |
|---|:-:|:-:|
| Login/logout, ubah profil & password sendiri | ✅ | ✅ |
| Kelola akun (buat, edit, nonaktifkan, reset password) | ✅ | ❌ |
| CRUD ruangan | ✅ | ❌ |
| Lihat daftar ruangan & kalender | ✅ | ✅ |
| Ajukan peminjaman | ✅ (langsung disetujui) | ✅ |
| Setujui / tolak | ✅ | ❌ |
| Batalkan | Semua | Milik sendiri |
| Riwayat | Semua | Milik sendiri |
| Laporan & ekspor, log aktivitas | ✅ | ❌ |

**Kategori user:** Mahasiswa, Dosen, Tendik, Organisasi (mis. HIMA).

**Persona**
- **Admin Prodi** — memproses pengajuan, mengelola ruangan & akun, membuat blok jadwal kuliah.
- **Mahasiswa/Organisasi** — mengajukan ruangan untuk kegiatan; wajib dosen PJ.
- **Dosen/Tendik** — meminjam untuk rapat, ujian praktikum, dll.; juga dapat dipilih sebagai dosen PJ.

## 5. Kebutuhan Fungsional

### 5.1 Autentikasi & Akun
| ID | Kebutuhan |
|---|---|
| FR-A1 | Login memakai **NRP/NIM/NIP (`nrp_nip`)** + password; tanpa registrasi publik. |
| FR-A2 | Password di-hash (bcrypt); minimal 8 karakter, huruf besar/kecil, angka. |
| FR-A3 | Akun baru atau yang direset admin wajib ganti password (`must_change_password`) sebelum mengakses fitur lain. |
| FR-A4 | Akun dinonaktifkan (bukan dihapus); akun nonaktif tidak dapat login. |
| FR-A5 | Pembatasan percobaan login (5x gagal → throttle); session timeout 120 menit. |
| FR-A6 | Admin aktif terakhir tidak dapat dinonaktifkan/diturunkan role-nya. |
| FR-A7 | Lupa password ditangani lewat reset oleh admin. |

### 5.2 Admin
| ID | Kebutuhan |
|---|---|
| FR-B1 | Dashboard: jumlah ruangan, peminjaman hari ini, pengajuan menunggu, ruangan terpopuler, jadwal hari ini. |
| FR-B2 | Manajemen user: tambah, edit, nonaktifkan/aktifkan, reset password; filter role/kategori/status. |
| FR-B3 | Manajemen ruangan: kode, nama, tipe, kapasitas, lokasi, fasilitas, foto, status (tersedia/maintenance); hapus diblokir bila ada peminjaman aktif. |
| FR-B4 | Manajemen peminjaman: daftar + filter, detail dengan deteksi bentrok, setujui, tolak (catatan wajib), batalkan. |
| FR-B5 | Admin dapat membuat peminjaman langsung berstatus Disetujui (termasuk blok "Jadwal Kuliah" lewat akun khusus). |
| FR-B6 | Laporan per periode, per ruangan, per kategori peminjam; ekspor PDF dan Excel. |
| FR-B7 | Log aktivitas (login, CRUD, approval, ekspor) dengan filter. |

### 5.3 User
| ID | Kebutuhan |
|---|---|
| FR-C1 | Dashboard: peminjaman aktif, status pengajuan terakhir, notifikasi terbaru. |
| FR-C2 | Cari ruangan: filter tanggal, jam, tipe, kapasitas minimal, fasilitas; tampil indikator kosong/terpakai pada slot. |
| FR-C3 | Kalender jadwal harian & mingguan, filter per ruangan. |
| FR-C4 | Form peminjaman: ruangan, tanggal, jam mulai–selesai, keperluan, jumlah peserta, dosen PJ. |
| FR-C5 | Riwayat dengan status: menunggu, disetujui, ditolak, dibatalkan, selesai, kedaluwarsa. |
| FR-C6 | Edit hanya untuk status menunggu; pembatalan hanya sebelum waktu mulai. |
| FR-C7 | Notifikasi in-app atas perubahan status (setuju/tolak/batal/kedaluwarsa/reset password). |

## 6. Aturan Bisnis
| ID | Aturan |
|---|---|
| BR-1 | Tidak boleh ada dua peminjaman **disetujui** yang tumpang tindih pada ruangan & tanggal sama (dicek saat pengajuan dan saat approval dengan row locking). |
| BR-2 | Jam mulai < jam selesai dan tidak di waktu lampau. |
| BR-3 | Ruangan maintenance tidak dapat dipinjam. |
| BR-4 | Pengajuan user minimal **H-1**; jam operasional **07:00–21:00**; durasi **30 menit – 4 jam** (dapat dikonfigurasi di `config/simaru.php`). Admin dikecualikan. |
| BR-5 | Jumlah peserta ≤ kapasitas ruangan. |
| BR-6 | Mahasiswa/Organisasi wajib dosen PJ aktif berkategori dosen. |
| BR-7 | Pengajuan menunggu yang melewati jam mulai → otomatis **kedaluwarsa**; disetujui yang lewat jam selesai → **selesai** (scheduler tiap 5 menit + sinkron saat halaman diakses). |
| BR-8 | Hanya status menunggu yang bisa diedit user. |

**Diagram status peminjaman**
```mermaid
stateDiagram-v2
    [*] --> menunggu: User mengajukan
    [*] --> disetujui: Admin buat langsung
    menunggu --> disetujui: Admin setujui
    menunggu --> ditolak: Admin tolak
    menunggu --> dibatalkan: User/Admin batal
    menunggu --> kedaluwarsa: Lewat waktu pakai
    disetujui --> dibatalkan: User/Admin batal
    disetujui --> selesai: Lewat jam selesai
```

## 7. Alur Utama
- **Akun:** Admin membuat akun (NRP/NIP, kategori, password awal) → user login → dipaksa ganti password.
- **Peminjaman:** User cek jadwal → ajukan → sistem validasi → status Menunggu → admin setujui/tolak → notifikasi → pemakaian → Selesai.
- **Jadwal kuliah:** Admin membuat peminjaman atas nama "Jadwal Kuliah" langsung Disetujui sehingga validasi bentrok tetap berlaku.

## 8. Model Data
```mermaid
erDiagram
    users ||--o{ bookings : "meminjam (user_id)"
    users ||--o{ bookings : "dosen PJ (dosen_pj_id)"
    users ||--o{ bookings : "approved_by"
    rooms ||--o{ bookings : "room_id"
    users ||--o{ notifications : "user_id"
    bookings ||--o{ notifications : "booking_id"
    users ||--o{ activity_logs : "user_id"
```
| Tabel | Kolom utama |
|---|---|
| users | id, name, nrp_nip (unik), email, password, role, kategori, no_hp, is_active, must_change_password |
| rooms | id, kode (unik), nama, tipe, lokasi, kapasitas, fasilitas (JSON), foto, status, deskripsi |
| bookings | id, user_id, room_id, dosen_pj_id, tanggal, jam_mulai, jam_selesai, keperluan, jumlah_peserta, status, catatan_admin, approved_by, approved_at |
| notifications | id, user_id, booking_id, judul, pesan, is_read |
| activity_logs | id, user_id, aksi, keterangan, ip_address, created_at |

## 9. Daftar Halaman
- **Umum:** Login, Wajib Ganti Password, Profil & Password, Kalender, Notifikasi.
- **Admin:** Dashboard, Data Pengguna, Data Ruangan, Data Peminjaman (+detail/approval, buat jadwal), Laporan, Log Aktivitas.
- **User:** Dashboard, Daftar & Detail Ruangan, Form Peminjaman, Edit Pengajuan, Riwayat.

## 10. Kebutuhan Non-Fungsional
| Aspek | Kebutuhan |
|---|---|
| Keamanan | Hash password, CSRF, proteksi XSS (React escaping) & SQL injection (Eloquent), RBAC server-side, session regenerate saat login. |
| Responsif | Nyaman di HP (sidebar off-canvas, layout grid adaptif). |
| Performa | Index komposit `(room_id, tanggal, status)` untuk validasi bentrok cepat. |
| Keandalan | Transaksi + `lockForUpdate` saat approval; backup database berkala (operasional). |
| Auditabilitas | Seluruh aksi penting tercatat di activity_logs. |
| Lokalisasi | Antarmuka & pesan dalam Bahasa Indonesia, zona waktu Asia/Jakarta. |

## 11. Konfigurasi Kebijakan
`config/simaru.php` (override lewat `.env`): `SIMARU_MIN_LEAD_DAYS`, `SIMARU_MIN_DURATION_MINUTES`, `SIMARU_MAX_DURATION_HOURS`, `SIMARU_OPERATING_START/END`, `SIMARU_DEFAULT_RESET_PASSWORD`.

## 12. Asumsi, Risiko & Catatan
| Item | Keterangan |
|---|---|
| PHP | Laravel 12 butuh PHP ≥ 8.2 (gunakan PHP 8.4 Laragon). |
| Excel | Ekspor memakai format SpreadsheetML `.xls` (tanpa paket tambahan); dapat diganti Laravel Excel bila perlu `.xlsx`. |
| Scheduler | Produksi perlu cron `php artisan schedule:run` tiap menit agar status otomatis akurat. |
| Foto ruangan | Perlu `php artisan storage:link`. |
| Password demo | Akun seeder hanya untuk pengembangan; wajib diganti sebelum produksi. |
| Risiko | Admin tunggal sebagai bottleneck persetujuan → mitigasi: notifikasi + kedaluwarsa otomatis. |

## 13. Roadmap
| Tahap | Status |
|---|---|
| Fondasi (setup, login, role, user) | ✅ Selesai |
| Inti (ruangan, peminjaman, bentrok, approval) | ✅ Selesai |
| Pendukung (kalender, notifikasi, laporan, log) | ✅ Selesai |
| Pengujian (13 uji otomatis lulus; UAT dosen & mahasiswa) | 🔄 UAT berjalan |
| Rilis (deploy, pelatihan admin, dokumentasi) | ⏳ Berikutnya |
| Lanjutan (v2) | Persetujuan berjenjang dosen PJ, QR check-in, notifikasi email/WhatsApp, peminjaman berulang, peminjaman peralatan lab |
