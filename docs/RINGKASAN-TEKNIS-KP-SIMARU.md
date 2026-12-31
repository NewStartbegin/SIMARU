# Ringkasan Teknis Aplikasi SIMARU
**Sistem Informasi Peminjaman Ruangan Program Studi Informatika**
*(Referensi Teknis Penyusunan Laporan Kerja Praktek / KP)*

---

## 1. Ringkasan & Tech Stack

### 1.1 Tujuan Utama Aplikasi SIMARU
**SIMARU (Sistem Informasi Peminjaman Ruangan)** adalah aplikasi web terpusat untuk mengelola peminjaman ruang kelas, laboratorium, dan ruang rapat di lingkungan Program Studi Informatika. Aplikasi ini bertujuan untuk:
1. Menghilangkan proses peminjaman manual yang rawan bentrok jadwal dan tidak terdokumentasi.
2. Menerapkan validasi aturan bisnis secara otomatis (pencegahan bentrok jadwal, pemeriksaan kapasitas ruangan, status *maintenance*, batas minimal pengajuan H-1, durasi maksimal, jam operasional, dan kewajiban Dosen Penanggung Jawab bagi Mahasiswa/Organisasi).
3. Menyediakan transparansi jadwal melalui kalender harian/mingguan serta notifikasi *in-app* atas perubahan status pengajuan.
4. Memudahkan Admin Prodi mengelola akun tanpa registrasi publik, mengelola ruangan, memproses persetujuan, mencatat blok jadwal kuliah, memantau log aktivitas, dan mengekspor laporan pemakaian ruangan ke format PDF dan Excel.

### 1.2 Daftar Lengkap Teknologi (Tech Stack)

Seluruh versi di bawah ini diverifikasi langsung dari `composer.json`, `package.json`, dan `.env`:

| Kategori | Teknologi / Paket | Versi | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| **Backend Runtime** | PHP | `^8.2` (berjalan di PHP 8.4.2) | Runtime bahasa pemrograman sisi server |
| **Backend Framework** | Laravel Framework (`laravel/framework`) | `^12.0` | Kerangka kerja utama MVC, routing, middleware, validasi, scheduler, session |
| **SPA Bridge** | Inertia.js Laravel (`inertiajs/inertia-laravel`) | `^2.0` | Penghubung server-side Laravel ke frontend React tanpa membangun REST API terpisah |
| **Frontend Library** | React (`react`, `react-dom`) | `^19.0.0` | Pustaka antarmuka pengguna berbasis komponen |
| **SPA Client** | Inertia.js React (`@inertiajs/react`) | `^2.0.0` | Client-side router, `useForm`, `usePage`, dan pengelolaan shared props |
| **Bahasa Frontend** | TypeScript (`typescript`) | `^5.7.2` | Static typing untuk seluruh halaman, komponen, dan props frontend |
| **Routing Helper** | Tightenco Ziggy (`tightenco/ziggy`) | `^2.4` | Ekspos named routes Laravel ke fungsi `route()` di JavaScript/TypeScript |
| **CSS & Styling** | Tailwind CSS (`tailwindcss`, `@tailwindcss/vite`, `tailwindcss-animate`) | `^4.0.0` / `^4.0.6` / `^1.0.7` | Utility-first CSS framework untuk antarmuka responsif |
| **UI Component Primitives** | Radix UI (`@radix-ui/react-dialog`, `select`, `dropdown-menu`, `checkbox`, `avatar`, `label`, `tooltip`, `navigation-menu`, `collapsible`, `separator`, `slot`, `toggle`, `toggle-group`) & Headless UI (`@headlessui/react`) | Radix `^1.1.x–2.1.x`, Headless UI `^2.2.0` | Komponen UI aksesibel bergaya shadcn (`components.json`) |
| **Styling Utilities & Icons** | `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority` | `^0.475.0`, `^2.1.1`, `^3.0.1`, `^0.7.1` | Ikon vektor konsisten dan manajemen varian kelas Tailwind |
| **Database** | MySQL (Produksi/Lokal via Laragon MySQL 8.0.30) & SQLite (`:memory:` untuk PHPUnit) | MySQL 8.0 / SQLite 3 | Penyimpanan data relasional (`DB_DATABASE=simarudb`) |
| **ORM & Query Builder** | Eloquent ORM & Laravel Query Builder | Bawaan Laravel `^12.0` | Pemetaan model relasional, transaksi DB (`DB::transaction`), dan *pessimistic locking* (`lockForUpdate`) |
| **Autentikasi & Keamanan** | Laravel Auth Guard (`web` / session-based), Bcrypt (`BCRYPT_ROUNDS=12`), `RateLimiter`, CSRF Protection | Bawaan Laravel `^12.0` | Autentikasi berbasis sesi (`SESSION_DRIVER=file`, `SESSION_LIFETIME=120` menit), hashing password, throttle login |
| **Ekspor Laporan** | Laravel DomPDF (`barryvdh/laravel-dompdf`) & XML SpreadsheetML generator native | `^3.1` | Ekspor laporan ke berkas `.pdf` (A4 Landscape) dan `.xls` multi-sheet (Detail Peminjaman & Rekap Per Ruangan) |
| **Build Tool & Bundler** | Vite (`vite`), `@vitejs/plugin-react`, `laravel-vite-plugin` | `^6.0`, `^4.3.4`, `^1.0` | Kompilasi & bundling aset TypeScript/React/Tailwind ke `public/build` |
| **Testing & Quality Tools** | PHPUnit (`phpunit/phpunit`), Laravel Pint (`laravel/pint`), ESLint (`eslint`), Prettier (`prettier`), Mockery (`mockery/mockery`), Faker (`fakerphp/faker`) | PHPUnit `^11.5.3`, Pint `^1.18`, ESLint `^9.17.0`, Prettier `^3.4.2` | Pengujian otomatis fitur/unit, formatting, dan linting kode |
| **Dev & Utility Tools** | Laravel Tinker (`^2.10.1`), Laravel Pail (`^1.2.2`), Laravel Sail (`^1.41`), `concurrently` (`^9.0.1`) | Sesuai `composer.json` & `package.json` | CLI debugging, tail log real-time, container dev, dan runner proses paralel |

### 1.3 Pola Arsitektur Sistem & Alur Komunikasi
SIMARU menerapkan pola arsitektur **Monolith MVC + Service Layer dengan Inertia.js Modern Monolith (SPA Bridge)**:

1. **Routing & Middleware Layer (`routes/web.php`, `routes/auth.php`, `bootstrap/app.php`)**:
   - Seluruh permintaan HTTP masuk melalui router Laravel dan disaring oleh *middleware pipeline* (`web`, `HandleInertiaRequests`, `auth`, `active`, `password.changed`, dan `role:admin|user`).
2. **Request Validation & Controller Layer (`app/Http/Requests`, `app/Http/Controllers`)**:
   - Form Request dan Controller memvalidasi input, mengoordinasikan alur aplikasi, lalu mendelegasikan aturan bisnis kompleks ke *Service Layer*.
3. **Service Layer (`app/Services/BookingService.php`)**:
   - Memusatkan logika inti domain peminjaman: sinkronisasi status otomatis (`syncStatuses`), deteksi bentrok jadwal (`findApprovedConflicts` / `hasConflict`), dan validasi seluruh aturan bisnis (`validateBusinessRules`).
4. **Model & Database Layer (`app/Models`, `database/migrations`)**:
   - Eloquent ORM berkomunikasi dengan MySQL menggunakan *prepared statements* (aman dari SQL Injection), transaksi atomik (`DB::transaction`), dan penguncian baris (`lockForUpdate`) untuk mencegah *race condition*.
5. **Presentation Layer (Inertia.js + React + TypeScript)**:
   - Pada muatan halaman pertama (*initial load*), Laravel merender root template Blade (`resources/views/app.blade.php`) yang menyematkan data awal JSON (`@inertia`) dan aset Vite (`@vite`).
   - Pada navigasi berikutnya, Inertia mengirim request XHR dengan header `X-Inertia: true`, lalu Controller mengembalikan respons JSON props melalui `Inertia::render(...)`. React merender ulang halaman secara SPA tanpa *full page reload*.
   - Khusus ekspor PDF dan Excel, Controller mengembalikan respons biner/dokumen langsung (DomPDF stream download / `application/vnd.ms-excel`).

```text
[Browser: React 19 + TypeScript + Tailwind CSS v4]
        │  HTTP / XHR (Inertia Protocol + CSRF Token + Session Cookie)
        ▼
[Laravel 12 Router & Middleware (auth, active, password.changed, role)]
        │
        ▼
[FormRequest & Controller] ──► [BookingService (Business Rules & Sync)]
        │                                       │
        ▼                                       ▼
[Eloquent ORM Models] ◄─────────────────────────┘
        │  Prepared Statements / Transactions / lockForUpdate()
        ▼
[MySQL Database: simarudb (5 Tabel)]  &  [Local Storage: public/rooms]
```

---

## 2. Aktor / Role & Hak Akses (RBAC)

Sistem menerapkan **Role-Based Access Control (RBAC)** di sisi server melalui middleware `EnsureUserHasRole` (`role:admin` dan `role:user`).

### 2.1 Daftar Aktor & Role
1. **Guest (Belum Login)**
   - Pengguna yang belum terautentikasi. Tidak tersedia fitur registrasi mandiri (`/register` tidak terdaftar dan mengembalikan HTTP 404).
2. **Admin (`role = 'admin'`)**
   - Pengelola sistem di tingkat Program Studi Informatika. Memiliki otoritas penuh atas akun pengguna, data ruangan, verifikasi peminjaman, jadwal kuliah, laporan, dan log aktivitas.
3. **User / Peminjam (`role = 'user'`)**
   - Civitas akademika peminjam ruangan. Setiap User memiliki atribut label **`kategori`** yang bersifat informasi/aturan bisnis (bukan pembeda hak akses route):
     - `mahasiswa` — Wajib mencantumkan Dosen Penanggung Jawab saat mengajukan peminjaman.
     - `organisasi` (contoh: HIMA IF) — Wajib mencantumkan Dosen Penanggung Jawab saat mengajukan peminjaman.
     - `dosen` — Tidak wajib Dosen PJ; akun Dosen aktif otomatis muncul di daftar pilihan Dosen PJ.
     - `tendik` — Tenaga kependidikan; tidak wajib Dosen PJ. (Juga digunakan untuk akun khusus `JADWAL-IF` / *Jadwal Kuliah Prodi Informatika*).

### 2.2 Matriks Hak Akses & Batasan Fitur

| Fitur / Modul | Guest | User (`role:user`) | Admin (`role:admin`) | Keterangan / Batasan |
| :--- | :---: | :---: | :---: | :--- |
| Registrasi Mandiri | ❌ | ❌ | ❌ | Dinonaktifkan sepenuhnya; akun hanya dibuat Admin / CLI `app:create-admin` |
| Login (`nrp_nip` + password) & Logout | ✅ (Login) | ✅ | ✅ | Hanya akun `is_active = true`; dibatasi 5 percobaan gagal |
| Wajib Ganti Password Pertama | ❌ | ✅ | ✅ | Diblokir dari semua menu lain bila `must_change_password = true` |
| Ubah Profil & Password Sendiri | ❌ | ✅ | ✅ | Mengubah `name`, `email`, `no_hp`, dan password; `nrp_nip` tidak bisa diubah sendiri |
| Dashboard | ❌ | ✅ (User) | ✅ (Admin) | Redirect otomatis berdasarkan role di `/` dan `/dashboard` |
| Manajemen Pengguna (Tambah, Edit, Nonaktifkan/Aktifkan, Reset Password) | ❌ | ❌ (403) | ✅ | Akun dinonaktifkan (bukan dihapus); tidak bisa menonaktifkan akun sendiri atau Admin aktif terakhir |
| Manajemen Ruangan (CRUD + Upload Foto + Toggle Maintenance) | ❌ | ❌ (403) | ✅ | Hapus ruangan ditolak jika masih memiliki peminjaman `menunggu`/`disetujui` pada hari ini/mendatang |
| Cari, Filter, & Lihat Detail Ruangan | ❌ | ✅ | ✅ (via Manajemen Ruangan) | User dapat memfilter ketersediaan slot berdasarkan tanggal & jam |
| Lihat Kalender Ruangan (Harian & Mingguan) | ❌ | ✅ | ✅ | Menampilkan jadwal `disetujui`, `menunggu`, dan `selesai` |
| Ajukan Peminjaman Ruangan | ❌ | ✅ (Status `menunggu`) | ✅ (Langsung `disetujui`) | User tunduk pada H-1, jam operasional, maks. 4 jam, & wajib Dosen PJ (Mhs/Org); Admin dapat *bypass* untuk blok Jadwal Kuliah |
| Edit Pengajuan Peminjaman | ❌ | ✅ (Milik sendiri, status `menunggu`) | ❌ (Gunakan proses/buat baru) | Diblokir jika status bukan `menunggu` atau waktu mulai sudah lewat |
| Setujui / Tolak Peminjaman | ❌ | ❌ (403) | ✅ | Tolak wajib mengisi `catatan_admin`; Setujui memvalidasi bentrok dengan *row locking* |
| Batalkan Peminjaman | ❌ | ✅ (Milik sendiri sebelum waktu mulai) | ✅ (Semua booking `menunggu`/`disetujui`) | Mengubah status menjadi `dibatalkan` + mengirim notifikasi |
| Lihat Riwayat Peminjaman | ❌ | ✅ (Milik sendiri) | ✅ (Semua peminjaman) | Menampilkan seluruh 6 status peminjaman |
| Notifikasi *In-App* | ❌ | ✅ (Milik sendiri) | ✅ (Milik sendiri) | Tandai dibaca per item atau tandai semua dibaca |
| Laporan & Ekspor PDF / Excel | ❌ | ❌ (403) | ✅ | Rekap per periode, per ruangan, per kategori peminjam |
| Log Aktivitas (Audit Trail) | ❌ | ❌ (403) | ✅ | Melihat catatan aktivitas seluruh pengguna |

---

## 3. Daftar Fitur Utama & Mekanisme Teknis

### 3.1 Autentikasi NRP/NIP, Keamanan Sesi, & Wajib Ganti Password
- **Login Kredensial `nrp_nip`**: Ditangani oleh `LoginRequest::authenticate()` menggunakan `Auth::attempt(['nrp_nip' => ..., 'password' => ..., 'is_active' => true])`.
- **Enkripsi Password**: Menggunakan Bcrypt (`BCRYPT_ROUNDS=12`) melalui `Hash::make()` dan cast `'password' => 'hashed'` pada model `User`. Aturan kompleksitas password: minimal 8 karakter, mengandung huruf besar, huruf kecil, dan angka (`Password::min(8)->letters()->mixedCase()->numbers()`).
- **Rate Limiting (Anti Brute-Force)**: Menggunakan `RateLimiter::tooManyAttempts($throttleKey, 5)` dengan kunci `lowercase(nrp_nip)|ip_address`. Jika gagal 5 kali, event `Lockout` dipicu dan login diblokir sementara dengan pesan sisa detik tunggu.
- **Keamanan Sesi**: Setelah login berhasil, `$request->session()->regenerate()` mencegah *Session Fixation*. Saat logout, sesi di-invalidate dan CSRF token di-regenerate. Timeout sesi diatur `SESSION_LIFETIME=120` menit.
- **Wajib Ganti Password (`must_change_password`)**: Akun baru yang dibuat Admin atau akun yang password-nya direset memiliki `must_change_password = true`. Middleware `EnsurePasswordChanged` mencegat setiap request ke halaman lain dan mengarahkan ke `/change-password` hingga pengguna mengganti password dengan nilai baru yang berbeda (`different:current_password`).

### 3.2 Proteksi Route dengan Middleware Pipeline
Didaftarkan di `bootstrap/app.php`:
1. `auth` — Memastikan pengguna sudah login.
2. `active` (`EnsureUserIsActive`) — Jika akun dinonaktifkan Admin saat sesi masih aktif, sistem otomatis melakukan logout paksa, meng-invalidate sesi, dan mengembalikan ke halaman login.
3. `password.changed` (`EnsurePasswordChanged`) — Memaksa pengguna dengan `must_change_password = true` menyelesaikan penggantian password terlebih dahulu.
4. `role:{role}` (`EnsureUserHasRole`) — Memeriksa `$request->user()?->role === $role`; jika tidak sesuai, mengembalikan HTTP `403 Forbidden`.
5. `HandleInertiaRequests` — Membagikan shared props global ke seluruh halaman React (`auth.user`, jumlah & daftar notifikasi belum dibaca, `simaruPolicy`, dan `flash` messages).

### 3.3 Manajemen Pengguna oleh Admin (CRUD, Aktivasi & Reset Password)
- Admin dapat membuat, mengubah, menonaktifkan, mengaktifkan kembali, dan menghapus akun melalui halaman manajemen pengguna. Penghapusan akun menghapus peminjaman dan notifikasi terkait, sementara activity log tetap tersimpan dengan `user_id` bernilai `NULL`.
- **Proteksi Admin Aktif Terakhir**: Operasi `update` dan `toggleActive` dijalankan di dalam `DB::transaction` dengan `lockForUpdate()` pada daftar admin aktif. Sistem menolak aksi jika akan menonaktifkan akun yang sedang dipakai sendiri atau membuat jumlah admin aktif menjadi 0.
- **Reset Password**: `POST /admin/users/{user}/reset-password` menerima password baru kustom atau acak yang dibuat admin dari UI. Password lama tidak dapat dibaca karena disimpan sebagai hash satu arah; UI menampilkan password baru setelah reset agar admin dapat menyampaikannya kepada pengguna. Sistem tidak memakai password default dan mencatat reset di `ActivityLog`.

### 3.4 Manajemen Ruangan & Upload File Foto
- Mendukung CRUD lengkap ruangan (`kode` otomatis uppercase, `nama`, `tipe`, `lokasi`, `kapasitas`, `fasilitas` disimpan sebagai array JSON, `status`, `deskripsi`).
- **Upload & Penghapusan File**: Foto divalidasi (`image`, `mimes:jpg,jpeg,png,webp`, `max:2048` KB / 2 MB) dan disimpan ke disk `public` pada direktori `storage/app/public/rooms` (diakses via symlink `public/storage` melalui accessor `$room->foto_url`). Saat foto diganti, dihapus (`remove_foto = true`), atau ruangan dihapus, berkas lama dihapus lewat `Storage::disk('public')->delete(...)`.
- **Proteksi Hapus Ruangan**: Ruangan tidak dapat dihapus jika masih memiliki booking berstatus `menunggu` atau `disetujui` dengan `tanggal >= hari ini`. Admin diarahkan mengubah status ke `maintenance`.

### 3.5 Pencarian Ruangan Real-Time & Kalender Jadwal
- **Pencarian Ruangan (`User\RoomsController@index`)**: Mendukung filter kata kunci (`kode`/`nama`/`lokasi`), `tipe`, `kapasitas_min`, `fasilitas` (pencocokan *case-insensitive* pada array JSON), dan cek ketersediaan waktu (`tanggal`, `jam_mulai`, `jam_selesai`). Jika slot waktu diisi, sistem menandai setiap ruangan dengan properti `slot_available` dan `has_conflict_in_slot` terhadap seluruh booking `disetujui` pada tanggal tersebut.
- **Kalender (`ScheduleController@index`)**: Mendukung tampilan **Mingguan** (Senin–Minggu) dan **Harian** (slot per jam `07:00–21:00`), filter ruangan, navigasi minggu/hari sebelumnya/berikutnya, serta modal detail jadwal.

### 3.6 Validasi Aturan Bisnis & Logika Anti-Bentrok Jadwal
Seluruh validasi dipusatkan pada `App\Services\BookingService::validateBusinessRules()` dengan parameter kebijakan di `config/simaru.php`:
1. **Status Ruangan**: Menolak jika `$room->status !== 'tersedia'` (`maintenance`).
2. **Validitas Waktu**: `jam_mulai < jam_selesai` dan waktu mulai (`tanggal + jam_mulai`) harus lebih besar dari `Carbon::now()`.
3. **Jam Operasional** (untuk User): Harus berada dalam rentang `07:00` – `21:00`.
4. **Batas Minimal Pengajuan H-1** (untuk User): `tanggal >= today + min_lead_days` (default 1 hari).
5. **Durasi Peminjaman**: Minimal `30 menit`, maksimal `4 jam` (240 menit) untuk User.
6. **Kapasitas Ruangan**: `1 <= jumlah_peserta <= room.kapasitas`.
7. **Dosen Penanggung Jawab**: Jika `$borrower->kategori` adalah `mahasiswa` atau `organisasi`, `dosen_pj_id` wajib diisi dan harus merujuk ke `users` dengan `kategori = 'dosen'` dan `is_active = true`.
8. **Algoritma Cek Bentrok Jadwal**:
   Dua interval waktu $[A_{\text{mulai}}, A_{\text{selesai}})$ dan $[B_{\text{mulai}}, B_{\text{selesai}})$ bentrok apabila:
   $$\text{existing.jam\_mulai} < \text{new.jam\_selesai} \quad \text{DAN} \quad \text{existing.jam\_selesai} > \text{new.jam\_mulai}$$
   Query dijalankan pada `room_id` dan `tanggal` yang sama dengan filter `status = 'disetujui'` (memanfaatkan composite index `bookings_conflict_idx` pada `(room_id, tanggal, status)`). Saat edit booking, `id != ignoreBookingId` ditambahkan.

### 3.7 Persetujuan (Approval), Penolakan, Pembatalan, & Jadwal Kuliah
- **Approval Atomik (`Admin\BookingsController@approve`)**: Dijalankan dalam `DB::transaction()` dengan `lockForUpdate()` pada record booking dan query cek bentrok (`findApprovedConflicts(..., lockForUpdate: true)`). Memastikan tidak terjadi *double-approval* jika dua request masuk bersamaan. Memeriksa ulang status masih `menunggu`, waktu pakai belum lewat, ruangan bukan `maintenance`, dan bebas bentrok sebelum mengubah status ke `disetujui`, mencatat `approved_by`, `approved_at`, `catatan_admin`, mengirim notifikasi ke peminjam, dan menulis log aktivitas.
- **Penolakan (`reject`)**: Wajib menyertakan `catatan_admin`, mengubah status ke `ditolak`, mengirim notifikasi beserta alasan ke peminjam.
- **Pembatalan (`cancel`)**: User hanya bisa membatalkan miliknya sendiri saat status `menunggu`/`disetujui` dan `startDateTime()->isFuture()`. Admin dapat membatalkan booking mana pun yang berstatus `menunggu`/`disetujui`.
- **Blok Jadwal Kuliah (`Admin\BookingsController@store`)**: Admin dapat membuat peminjaman langsung berstatus `disetujui` (misalnya atas nama akun `JADWAL-IF`) dengan *bypass* aturan H-1 dan durasi maksimal, namun tetap menjalankan validasi kapasitas, status ruangan, dan cek bentrok dalam transaksi `lockForUpdate()`.

### 3.8 Sinkronisasi Status Otomatis (`kedaluwarsa` & `selesai`)
- Dilakukan oleh `BookingService::syncStatuses()`:
  - Booking `menunggu` yang melewati waktu mulai (`tanggal < hari_ini` atau `tanggal = hari_ini AND jam_mulai <= jam_sekarang`) otomatis diubah menjadi **`kedaluwarsa`** dan sistem mengirim notifikasi in-app ke peminjam.
  - Booking `disetujui` yang melewati jam selesai (`tanggal < hari_ini` atau `tanggal = hari_ini AND jam_selesai <= jam_sekarang`) otomatis diubah menjadi **`selesai`**.
- Dipicu melalui dua mekanisme: (1) otomatis *on-demand* saat dashboard, daftar booking, kalender, katalog ruangan, dan laporan diakses; (2) terjadwal setiap 5 menit melalui `Schedule::command('simaru:sync-bookings')->everyFiveMinutes()` di `routes/console.php`.

### 3.9 Notifikasi In-App, Laporan PDF/Excel, & Log Aktivitas
- **Notifikasi (`Notification::sendTo`)**: Dikirim ke semua Admin aktif saat User mengajukan/membatalkan peminjaman, dan dikirim ke User saat Admin menyetujui/menolak/membatalkan/membuatkan jadwal/mereset password atau saat pengajuan kedaluwarsa. Jumlah belum dibaca tampil real-time di ikon lonceng header dan sidebar.
- **Laporan & Ekspor (`Admin\ReportsController`)**: Menampilkan ringkasan status, rekap per ruangan, rekap per kategori peminjam, dan tabel detail dengan filter periode, ruangan, kategori, serta status.
  - **Ekspor PDF**: Menggunakan `Barryvdh\DomPDF\Facade\Pdf::loadView('reports.bookings-pdf', ...)->setPaper('a4', 'landscape')`.
  - **Ekspor Excel**: Menghasilkan dokumen XML SpreadsheetML (`.xls`, `Content-Type: application/vnd.ms-excel`) dengan dua worksheet: *Detail Peminjaman* dan *Rekap Per Ruangan*.
- **Log Aktivitas (`ActivityLog::record`)**: Mencatat `user_id`, `aksi` (seperti `login`, `logout`, `create_user`, `reset_password`, `create_room`, `create_booking`, `approve_booking`, `reject_booking`, `export_report_pdf`, dll.), `keterangan`, `ip_address`, dan `created_at`.

---

## 4. Daftar Endpoint API / Route

Berikut seluruh daftar route aplikasi yang terdaftar di `routes/auth.php` dan `routes/web.php`:

### 4.1 Route Autentikasi & Umum

| Method | Endpoint / Route | Nama Route | Controller / Aksi | Deskripsi Fungsi | Role Diizinkan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | `home` | Closure | Redirect ke `/login`, `/change-password`, `/admin/dashboard`, atau `/user/dashboard` | Publik |
| `GET` | `/login` | `login` | `Auth\AuthenticatedSessionController@create` | Menampilkan halaman login (NRP/NIP & password) | Guest |
| `POST` | `/login` | — | `Auth\AuthenticatedSessionController@store` | Memproses autentikasi, rate limit, dan logging | Guest |
| `GET` | `/change-password` | `password.force.edit` | `Auth\ForcePasswordChangeController@edit` | Menampilkan halaman wajib ganti password pertama | Authenticated (`auth`, `active`) |
| `POST` | `/change-password` | `password.force.update` | `Auth\ForcePasswordChangeController@update` | Menyimpan password baru & mematikan flag `must_change_password` | Authenticated (`auth`, `active`) |
| `POST` | `/logout` | `logout` | `Auth\AuthenticatedSessionController@destroy` | Mengakhiri sesi pengguna & mencatat log logout | Authenticated (`auth`, `active`) |
| `GET` | `/dashboard` | `dashboard` | Closure | Redirect ke dashboard sesuai role (`admin` atau `user`) | Admin, User |
| `GET` | `/profile` | `profile.edit` | `ProfileController@edit` | Menampilkan halaman profil & ubah password sendiri | Admin, User |
| `PUT` | `/profile` | `profile.update` | `ProfileController@update` | Memperbarui `name`, `email`, dan `no_hp` sendiri | Admin, User |
| `PUT` | `/profile/password` | `profile.password` | `ProfileController@updatePassword` | Mengubah password sendiri dengan verifikasi password lama | Admin, User |
| `GET` | `/calendar` | `calendar.index` | `ScheduleController@index` | Menampilkan kalender jadwal ruangan (tampilan harian/mingguan) | Admin, User |
| `GET` | `/notifications` | `notifications.index` | `NotificationsController@index` | Menampilkan daftar notifikasi pengguna (paginasi) | Admin, User |
| `PATCH` | `/notifications/{notification}/read` | `notifications.read` | `NotificationsController@markAsRead` | Menandai satu notifikasi sebagai sudah dibaca | Admin, User (Pemilik) |
| `POST` | `/notifications/read-all` | `notifications.read-all` | `NotificationsController@markAllAsRead` | Menandai seluruh notifikasi pengguna sebagai sudah dibaca | Admin, User |

### 4.2 Route Area Admin (`prefix: /admin`, middleware: `auth`, `active`, `password.changed`, `role:admin`)

| Method | Endpoint / Route | Nama Route | Controller / Aksi | Deskripsi Fungsi | Role Diizinkan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/admin/dashboard` | `admin.dashboard` | `Admin\DashboardController` | Menampilkan statistik KPI, ruangan terpopuler, pending & jadwal hari ini | Admin |
| `GET` | `/admin/users` | `admin.users.index` | `Admin\UsersController@index` | Menampilkan daftar akun dengan pencarian & filter role/kategori/status | Admin |
| `GET` | `/admin/users/create` | `admin.users.create` | `Admin\UsersController@create` | Menampilkan form tambah akun baru | Admin |
| `POST` | `/admin/users` | `admin.users.store` | `Admin\UsersController@store` | Menyimpan akun baru dengan password ter-hash | Admin |
| `GET` | `/admin/users/{user}/edit` | `admin.users.edit` | `Admin\UsersController@edit` | Menampilkan form edit akun pengguna | Admin |
| `PUT` | `/admin/users/{user}` | `admin.users.update` | `Admin\UsersController@update` | Memperbarui data, role, status aktif, atau password pengguna | Admin |
| `PATCH` | `/admin/users/{user}/toggle-active` | `admin.users.toggle-active` | `Admin\UsersController@toggleActive` | Menonaktifkan atau mengaktifkan kembali akun pengguna | Admin |
| `POST` | `/admin/users/{user}/reset-password` | `admin.users.reset-password` | `Admin\UsersController@resetPassword` | Mereset password pengguna & mewajibkan ganti password saat login | Admin |
| `GET` | `/admin/rooms` | `admin.rooms.index` | `Admin\RoomsController@index` | Menampilkan daftar ruangan dengan filter tipe & status | Admin |
| `GET` | `/admin/rooms/create` | `admin.rooms.create` | `Admin\RoomsController@create` | Menampilkan form tambah ruangan | Admin |
| `POST` | `/admin/rooms` | `admin.rooms.store` | `Admin\RoomsController@store` | Menyimpan ruangan baru beserta upload foto & daftar fasilitas | Admin |
| `GET` | `/admin/rooms/{room}/edit` | `admin.rooms.edit` | `Admin\RoomsController@edit` | Menampilkan form edit ruangan | Admin |
| `PUT` / `POST` | `/admin/rooms/{room}` | `admin.rooms.update` | `Admin\RoomsController@update` | Memperbarui data ruangan, mengganti/menghapus foto (`multipart/form-data`) | Admin |
| `PATCH` | `/admin/rooms/{room}/toggle-status` | `admin.rooms.toggle-status` | `Admin\RoomsController@toggleStatus` | Mengubah status ruangan antara `tersedia` dan `maintenance` | Admin |
| `DELETE` | `/admin/rooms/{room}` | `admin.rooms.destroy` | `Admin\RoomsController@destroy` | Menghapus ruangan (ditolak jika ada peminjaman aktif/menunggu) | Admin |
| `GET` | `/admin/bookings` | `admin.bookings.index` | `Admin\BookingsController@index` | Menampilkan daftar seluruh peminjaman dengan filter lengkap & tab status | Admin |
| `GET` | `/admin/bookings/create` | `admin.bookings.create` | `Admin\BookingsController@create` | Menampilkan form buat peminjaman langsung / blok jadwal kuliah | Admin |
| `POST` | `/admin/bookings` | `admin.bookings.store` | `Admin\BookingsController@store` | Menyimpan peminjaman langsung berstatus `disetujui` + cek bentrok | Admin |
| `GET` | `/admin/bookings/{booking}` | `admin.bookings.show` | `Admin\BookingsController@show` | Menampilkan detail peminjaman + deteksi konflik jadwal | Admin |
| `POST` | `/admin/bookings/{booking}/approve` | `admin.bookings.approve` | `Admin\BookingsController@approve` | Menyetujui pengajuan `menunggu` (dengan `lockForUpdate` anti-bentrok) | Admin |
| `POST` | `/admin/bookings/{booking}/reject` | `admin.bookings.reject` | `Admin\BookingsController@reject` | Menolak pengajuan `menunggu` (wajib `catatan_admin`) | Admin |
| `POST` | `/admin/bookings/{booking}/cancel` | `admin.bookings.cancel` | `Admin\BookingsController@cancel` | Membatalkan peminjaman `menunggu` atau `disetujui` | Admin |
| `GET` | `/admin/reports` | `admin.reports.index` | `Admin\ReportsController@index` | Menampilkan rekap laporan per periode, ruangan, dan kategori | Admin |
| `GET` | `/admin/reports/export-pdf` | `admin.reports.export-pdf` | `Admin\ReportsController@exportPdf` | Mengunduh laporan dalam format PDF (DomPDF A4 Landscape) | Admin |
| `GET` | `/admin/reports/export-excel` | `admin.reports.export-excel` | `Admin\ReportsController@exportExcel` | Mengunduh laporan dalam format Excel (`.xls` SpreadsheetML 2 sheet) | Admin |
| `GET` | `/admin/activity-logs` | `admin.activity-logs.index` | `Admin\ActivityLogsController@index` | Menampilkan log aktivitas sistem dengan filter pencarian, aksi, & user | Admin |

### 4.3 Route Area User (`prefix: /user`, middleware: `auth`, `active`, `password.changed`, `role:user`)

| Method | Endpoint / Route | Nama Route | Controller / Aksi | Deskripsi Fungsi | Role Diizinkan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/user/dashboard` | `user.dashboard` | `User\DashboardController` | Menampilkan ringkasan peminjaman aktif, riwayat terbaru, & notifikasi | User |
| `GET` | `/user/rooms` | `user.rooms.index` | `User\RoomsController@index` | Menampilkan katalog & pencarian ruangan (filter tanggal/jam/tipe/kapasitas/fasilitas) | User |
| `GET` | `/user/rooms/{room}` | `user.rooms.show` | `User\RoomsController@show` | Menampilkan detail ruangan beserta daftar jadwal mendatangnya | User |
| `GET` | `/user/bookings` | `user.bookings.index` | `User\BookingsController@index` | Menampilkan riwayat & status peminjaman milik sendiri | User |
| `GET` | `/user/bookings/create` | `user.bookings.create` | `User\BookingsController@create` | Menampilkan form pengajuan peminjaman (mendukung query prefill) | User |
| `POST` | `/user/bookings` | `user.bookings.store` | `User\BookingsController@store` | Menyimpan pengajuan peminjaman baru (`menunggu`) + validasi bisnis | User |
| `GET` | `/user/bookings/{booking}/edit` | `user.bookings.edit` | `User\BookingsController@edit` | Menampilkan form edit pengajuan (hanya milik sendiri & status `menunggu`) | User |
| `PUT` | `/user/bookings/{booking}` | `user.bookings.update` | `User\BookingsController@update` | Memperbarui pengajuan `menunggu` + validasi ulang aturan bisnis | User |
| `POST` | `/user/bookings/{booking}/cancel` | `user.bookings.cancel` | `User\BookingsController@cancel` | Membatalkan peminjaman milik sendiri sebelum waktu mulai | User |

*(Catatan: Selain 49 route aplikasi di atas, Laravel menyediakan route bawaan sistem `/up` untuk health check dan `/storage/{path}` untuk disk local).*

---

## 5. Skema Basis Data (ERD, TRD, dan Data Dictionary)

### 5.1 Diagram Relasi Entitas (ERD)

```mermaid
erDiagram
    users ||--o{ bookings : "mengajukan (user_id)"
    users ||--o{ bookings : "menjadi Dosen PJ (dosen_pj_id)"
    users ||--o{ bookings : "memproses (approved_by)"
    rooms ||--o{ bookings : "dipinjam pada (room_id)"
    users ||--o{ notifications : "menerima (user_id)"
    bookings ||--o{ notifications : "terkait (booking_id)"
    users ||--o{ activity_logs : "melakukan (user_id)"

    users {
        bigint id PK
        varchar name
        varchar nrp_nip UK
        varchar email UK
        timestamp email_verified_at
        varchar password
        enum role
        enum kategori
        varchar no_hp
        boolean is_active
        boolean must_change_password
        varchar remember_token
        timestamp created_at
        timestamp updated_at
    }

    rooms {
        bigint id PK
        varchar kode UK
        varchar nama
        enum tipe
        varchar lokasi
        int kapasitas
        json fasilitas
        varchar foto
        enum status
        text deskripsi
        timestamp created_at
        timestamp updated_at
    }

    bookings {
        bigint id PK
        bigint user_id FK
        bigint room_id FK
        bigint dosen_pj_id FK
        date tanggal
        time jam_mulai
        time jam_selesai
        text keperluan
        int jumlah_peserta
        enum status
        text catatan_admin
        bigint approved_by FK
        timestamp approved_at
        timestamp created_at
        timestamp updated_at
    }

    notifications {
        bigint id PK
        bigint user_id FK
        bigint booking_id FK
        varchar judul
        text pesan
        boolean is_read
        timestamp created_at
        timestamp updated_at
    }

    activity_logs {
        bigint id PK
        bigint user_id FK
        varchar aksi
        text keterangan
        varchar ip_address
        timestamp created_at
    }
```

### 5.2 Data Dictionary Lengkap (Seluruh 5 Tabel)

#### Tabel 1: `users`
Sumber migrasi: `database/migrations/0001_01_01_000000_create_users_table.php`

| Nama Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PRIMARY KEY`, `AUTO_INCREMENT` | — | ID unik pengguna |
| `name` | `VARCHAR(255)` | `NOT NULL` | — | Nama lengkap pengguna |
| `nrp_nip` | `VARCHAR(50)` | `NOT NULL`, `UNIQUE` | — | NRP/NIM/NIP sebagai kredensial utama login |
| `email` | `VARCHAR(255)` | `NULLABLE`, `UNIQUE` | `NULL` | Alamat email opsional pengguna |
| `email_verified_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu verifikasi email |
| `password` | `VARCHAR(255)` | `NOT NULL` | — | Password terenkripsi (Bcrypt 12 rounds) |
| `role` | `ENUM('admin','user')` | `NOT NULL`, `INDEX` (komposit) | `'user'` | Hak akses sistem |
| `kategori` | `ENUM('mahasiswa','dosen','tendik','organisasi')` | `NULLABLE`, `INDEX` | `NULL` | Label kategori peminjam (wajib untuk role `user`) |
| `no_hp` | `VARCHAR(25)` | `NULLABLE` | `NULL` | Nomor HP / WhatsApp pengguna |
| `is_active` | `BOOLEAN` (`TINYINT(1)`) | `NOT NULL`, `INDEX` (komposit) | `1` (`true`) | Status aktif akun (akun dinonaktifkan, bukan dihapus) |
| `must_change_password` | `BOOLEAN` (`TINYINT(1)`) | `NOT NULL` | `1` (`true`) | Penanda wajib ganti password saat login berikutnya |
| `remember_token` | `VARCHAR(100)` | `NULLABLE` | `NULL` | Token fitur "Ingat saya" |
| `created_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu pembuatan akun |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu pembaruan terakhir |

*Index tambahan:* `INDEX(role, is_active)`, `INDEX(kategori)`.

---

#### Tabel 2: `rooms`
Sumber migrasi: `database/migrations/2026_01_01_000001_create_rooms_table.php`

| Nama Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PRIMARY KEY`, `AUTO_INCREMENT` | — | ID unik ruangan |
| `kode` | `VARCHAR(30)` | `NOT NULL`, `UNIQUE` | — | Kode unik ruangan (mis. `IF-101`, `LAB-RPL`, `RR-IF1`) |
| `nama` | `VARCHAR(150)` | `NOT NULL` | — | Nama lengkap ruangan |
| `tipe` | `ENUM('kelas','lab','ruang_rapat')` | `NOT NULL`, `INDEX` (komposit) | `'kelas'` | Jenis ruangan |
| `lokasi` | `VARCHAR(150)` | `NOT NULL` | — | Gedung / lantai lokasi ruangan |
| `kapasitas` | `INT UNSIGNED` | `NOT NULL` | — | Daya tampung maksimal peserta |
| `fasilitas` | `JSON` | `NULLABLE` | `NULL` | Daftar fasilitas dalam format array JSON (mis. `["Proyektor","AC"]`) |
| `foto` | `VARCHAR(255)` | `NULLABLE` | `NULL` | Path relatif file foto di disk `public` (`rooms/...`) |
| `status` | `ENUM('tersedia','maintenance')` | `NOT NULL`, `INDEX` (komposit) | `'tersedia'` | Status ketersediaan operasional ruangan |
| `deskripsi` | `TEXT` | `NULLABLE` | `NULL` | Keterangan tambahan ruangan |
| `created_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu pembuatan data ruangan |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu pembaruan data ruangan |

*Index tambahan:* `INDEX(tipe, status)`.

---

#### Tabel 3: `bookings`
Sumber migrasi: `database/migrations/2026_01_01_000002_create_bookings_table.php`

| Nama Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PRIMARY KEY`, `AUTO_INCREMENT` | — | ID unik peminjaman |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL`, `FK → users(id)` `ON DELETE CASCADE` | — | Peminjam / pemilik jadwal |
| `room_id` | `BIGINT UNSIGNED` | `NOT NULL`, `FK → rooms(id)` `ON DELETE CASCADE` | — | Ruangan yang dipinjam |
| `dosen_pj_id` | `BIGINT UNSIGNED` | `NULLABLE`, `FK → users(id)` `ON DELETE SET NULL` | `NULL` | Dosen Penanggung Jawab (wajib bagi `mahasiswa`/`organisasi`) |
| `tanggal` | `DATE` | `NOT NULL`, `INDEX` (komposit) | — | Tanggal pemakaian ruangan (`YYYY-MM-DD`) |
| `jam_mulai` | `TIME` | `NOT NULL` | — | Jam mulai pemakaian (`HH:MM:SS`) |
| `jam_selesai` | `TIME` | `NOT NULL` | — | Jam selesai pemakaian (`HH:MM:SS`) |
| `keperluan` | `TEXT` | `NOT NULL` | — | Agenda / keperluan kegiatan peminjaman |
| `jumlah_peserta` | `INT UNSIGNED` | `NOT NULL` | — | Jumlah peserta kegiatan (maksimal ≤ `rooms.kapasitas`) |
| `status` | `ENUM('menunggu','disetujui','ditolak','dibatalkan','selesai','kedaluwarsa')` | `NOT NULL`, `INDEX` (komposit) | `'menunggu'` | Status siklus hidup peminjaman |
| `catatan_admin` | `TEXT` | `NULLABLE` | `NULL` | Catatan persetujuan, alasan penolakan, atau pembatalan dari Admin |
| `approved_by` | `BIGINT UNSIGNED` | `NULLABLE`, `FK → users(id)` `ON DELETE SET NULL` | `NULL` | Admin yang memproses (setujui/tolak/batalkan) |
| `approved_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu pemrosesan oleh Admin |
| `created_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu pengajuan dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu pembaruan terakhir |

*Index tambahan:* `INDEX bookings_conflict_idx (room_id, tanggal, status)`, `INDEX(user_id, status)`, `INDEX(tanggal, status)`.

---

#### Tabel 4: `notifications`
Sumber migrasi: `database/migrations/2026_01_01_000003_create_notifications_table.php`

| Nama Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PRIMARY KEY`, `AUTO_INCREMENT` | — | ID unik notifikasi |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL`, `FK → users(id)` `ON DELETE CASCADE` | — | Pengguna penerima notifikasi |
| `booking_id` | `BIGINT UNSIGNED` | `NULLABLE`, `FK → bookings(id)` `ON DELETE SET NULL` | `NULL` | Referensi peminjaman terkait (opsional untuk deep-link) |
| `judul` | `VARCHAR(150)` | `NOT NULL` | — | Judul singkat notifikasi |
| `pesan` | `TEXT` | `NOT NULL` | — | Isi pesan detail notifikasi |
| `is_read` | `BOOLEAN` (`TINYINT(1)`) | `NOT NULL` | `0` (`false`) | Status sudah dibaca atau belum |
| `created_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu notifikasi dikirim |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | `NULL` | Waktu status dibaca diperbarui |

*Index tambahan:* `INDEX(user_id, is_read, created_at)`.

---

#### Tabel 5: `activity_logs`
Sumber migrasi: `database/migrations/2026_01_01_000004_create_activity_logs_table.php`

| Nama Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PRIMARY KEY`, `AUTO_INCREMENT` | — | ID unik log aktivitas |
| `user_id` | `BIGINT UNSIGNED` | `NULLABLE`, `FK → users(id)` `ON DELETE SET NULL` | `NULL` | Aktor pelaksana aksi (`NULL` jika sistem) |
| `aksi` | `VARCHAR(100)` | `NOT NULL`, `INDEX` (komposit) | — | Kode aksi (mis. `login`, `approve_booking`, `reset_password`) |
| `keterangan` | `TEXT` | `NOT NULL` | — | Deskripsi rinci aktivitas yang dilakukan |
| `ip_address` | `VARCHAR(45)` | `NULLABLE` | `NULL` | Alamat IPv4/IPv6 klien |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `INDEX` (komposit) | `CURRENT_TIMESTAMP` | Waktu kejadian (tidak memiliki `updated_at`) |

*Index tambahan:* `INDEX(aksi, created_at)`, `INDEX(user_id)`.

### 5.3 Ringkasan Relasi Antar Tabel & Aturan `ON DELETE`
| Relasi | Kardinalitas | Foreign Key | Aturan `ON DELETE` |
| :--- | :--- | :--- | :--- |
| `users` → `bookings` (Peminjam) | 1 : N | `bookings.user_id → users.id` | `CASCADE` |
| `rooms` → `bookings` | 1 : N | `bookings.room_id → rooms.id` | `CASCADE` |
| `users` → `bookings` (Dosen PJ) | 1 : N (opsional) | `bookings.dosen_pj_id → users.id` | `SET NULL` |
| `users` → `bookings` (Approver) | 1 : N (opsional) | `bookings.approved_by → users.id` | `SET NULL` |
| `users` → `notifications` | 1 : N | `notifications.user_id → users.id` | `CASCADE` |
| `bookings` → `notifications` | 1 : N (opsional) | `notifications.booking_id → bookings.id` | `SET NULL` |
| `users` → `activity_logs` | 1 : N (opsional) | `activity_logs.user_id → users.id` | `SET NULL` |

---

## 6. Alur Proses Utama (Untuk Use Case & Activity Diagram)

### 6.1 Daftar Use Case Lengkap

| Kode | Nama Use Case | Aktor | Skenario Singkat |
| :--- | :--- | :--- | :--- |
| **UC-01** | Login ke Sistem | Admin, User | Pengguna memasukkan `nrp_nip` dan password; sistem memvalidasi kredensial, status aktif, dan rate limit. |
| **UC-02** | Ganti Password Wajib Pertama | Admin, User | Pengguna dengan `must_change_password = true` diarahkan mengganti password awal sebelum mengakses menu lain. |
| **UC-03** | Logout dari Sistem | Admin, User | Pengguna keluar, sistem mencatat log aktivitas dan menghapus sesi. |
| **UC-04** | Kelola Profil & Password Sendiri | Admin, User | Pengguna memperbarui nama, email, nomor HP, atau mengubah password akunnya. |
| **UC-05** | Melihat Dashboard Admin | Admin | Admin melihat KPI ruangan, peminjaman hari ini, pengajuan menunggu, dan ruangan terpopuler. |
| **UC-06** | Kelola Data Pengguna | Admin | Admin mencari, menambah, dan mengedit akun pengguna beserta NRP/NIP dan kategorinya. |
| **UC-07** | Nonaktifkan / Aktifkan Akun | Admin | Admin menonaktifkan atau mengaktifkan kembali akun pengguna tanpa menghapus riwayatnya. |
| **UC-08** | Reset Password Pengguna | Admin | Admin mereset password pengguna yang lupa dan menandai `must_change_password = true`. |
| **UC-09** | Kelola Data Ruangan (CRUD) | Admin | Admin menambah, mengubah, mengunggah foto, mengelola fasilitas, atau menghapus ruangan. |
| **UC-10** | Ubah Status Maintenance Ruangan | Admin | Admin mengalihkan status ruangan antara `tersedia` dan `maintenance`. |
| **UC-11** | Lihat Kalender Jadwal Ruangan | Admin, User | Aktor melihat jadwal ruangan dalam tampilan harian atau mingguan serta filter per ruangan. |
| **UC-12** | Melihat Dashboard Peminjam | User | Peminjam melihat peminjaman aktif yang disetujui, status pengajuan terakhir, dan notifikasi terbaru. |
| **UC-13** | Cari & Filter Ketersediaan Ruangan | User | Peminjam mencari ruangan berdasarkan kata kunci, tipe, kapasitas, fasilitas, serta slot tanggal & jam. |
| **UC-14** | Ajukan Peminjaman Ruangan | User | Peminjam mengisi form peminjaman; sistem memvalidasi seluruh aturan bisnis dan menyimpan status `menunggu`. |
| **UC-15** | Edit Pengajuan Peminjaman | User | Peminjam mengubah detail pengajuan miliknya yang masih berstatus `menunggu`. |
| **UC-16** | Batalkan Peminjaman | User, Admin | Peminjam membatalkan booking miliknya sebelum waktu mulai; Admin dapat membatalkan booking siapa saja. |
| **UC-17** | Lihat Riwayat & Status Peminjaman | User, Admin | User melihat riwayat pribadinya; Admin melihat seluruh peminjaman dengan filter status/ruangan/tanggal. |
| **UC-18** | Setujui / Tolak Peminjaman | Admin | Admin meninjau detail & potensi bentrok, lalu menyetujui (dengan row-lock) atau menolak dengan catatan wajib. |
| **UC-19** | Buat Jadwal Langsung / Jadwal Kuliah | Admin | Admin membuat peminjaman langsung berstatus `disetujui` (mis. blok jadwal kuliah) dengan validasi bentrok. |
| **UC-20** | Kelola Notifikasi In-App | Admin, User | Pengguna membaca daftar notifikasi dan menandai dibaca (satuan atau seluruhnya). |
| **UC-21** | Lihat Laporan & Ekspor PDF/Excel | Admin | Admin memfilter rekap periode/ruangan/kategori dan mengunduh berkas PDF atau Excel. |
| **UC-22** | Pantau Log Aktivitas | Admin | Admin menelusuri audit trail sistem berdasarkan pengguna, jenis aksi, dan kata kunci. |

### 6.2 Urutan Langkah Proses Bisnis Krusial (Untuk Activity Diagram)

#### Proses 1: Login & Wajib Ganti Password Pertama
1. Pengguna membuka `/login`, mengisi `nrp_nip` dan `password`, lalu menekan **Masuk**.
2. `LoginRequest` memeriksa `RateLimiter` (maksimal 5 percobaan gagal per `nrp_nip|IP`). Jika terlampaui, tampilkan pesan *throttle*.
3. Sistem memeriksa apakah akun ada dan berstatus `is_active = true`. Jika nonaktif, tolak login.
4. `Auth::attempt` memverifikasi kecocokan `nrp_nip` dan hash password Bcrypt. Jika gagal, tambah hit `RateLimiter` dan kembalikan error.
5. Jika valid: hapus hit `RateLimiter`, panggil `$request->session()->regenerate()`, dan catat `ActivityLog('login')`.
6. Sistem memeriksa `must_change_password`:
   - Jika `true`: redirect ke `/change-password`. Pengguna mengisi password lama, password baru, dan konfirmasi → validasi lolos → password di-hash, `must_change_password` diubah menjadi `false`, catat `ActivityLog('force_change_password')` → redirect ke dashboard sesuai role.
   - Jika `false`: langsung redirect ke `/admin/dashboard` (Admin) atau `/user/dashboard` (User).

#### Proses 2: Pengajuan Peminjaman Ruangan oleh User
1. User mengecek ruangan melalui `/user/rooms` (atau `/calendar`) dan mengklik **Pinjam** → diarahkan ke `/user/bookings/create` (dengan prefill ruangan/tanggal/jam bila ada).
2. User memilih ruangan, tanggal, jam mulai–selesai, jumlah peserta, keperluan, serta **Dosen Penanggung Jawab** (wajib untuk Mahasiswa/Organisasi).
3. User menekan **Kirim Pengajuan Peminjaman** (`POST /user/bookings`).
4. Controller memvalidasi format input, lalu memanggil `BookingService::validateBusinessRules()`:
   - Cek ruangan berstatus `tersedia` (bukan `maintenance`).
   - Cek `jam_mulai < jam_selesai`, bukan waktu lampau, dan berada di jam operasional `07:00–21:00`.
   - Cek tanggal memenuhi batas minimal **H-1** dan durasi antara 30 menit s.d. 4 jam.
   - Cek `jumlah_peserta <= room.kapasitas`.
   - Cek kewajiban & validitas `dosen_pj_id` (harus user aktif berkategori `dosen`).
   - Cek bentrok terhadap booking `disetujui` pada ruangan dan tanggal yang sama.
5. Jika ada pelanggaran, kembalikan ke form dengan pesan error spesifik per kolom.
6. Jika seluruh aturan lolos: simpan record di `bookings` dengan status `menunggu`, kirim `Notification` ke seluruh Admin aktif, catat `ActivityLog('create_booking')`, dan redirect ke `/user/bookings` dengan flash sukses.

#### Proses 3: Validasi & Persetujuan / Penolakan oleh Admin
1. Admin membuka `/admin/bookings` (otomatis menjalankan `syncStatuses()`) dan memilih salah satu pengajuan `menunggu` → `/admin/bookings/{booking}`.
2. Sistem menampilkan detail pengajuan dan mengecek apakah ada jadwal `disetujui` yang bentrok (`conflicts`). Jika ada bentrok, banner peringatan muncul dan tombol **Setujui** dinonaktifkan.
3. **Alur Setujui (`POST /admin/bookings/{booking}/approve`)**:
   - Masuk `DB::transaction()`, kunci baris booking (`lockForUpdate()`).
   - Validasi ulang status masih `menunggu`, waktu mulai belum lewat (jika lewat → ubah ke `kedaluwarsa`), ruangan bukan `maintenance`, dan tidak ada bentrok jadwal (`lockForUpdate()`).
   - Update status → `disetujui`, simpan `catatan_admin`, `approved_by`, dan `approved_at`.
   - Kirim `Notification` ke peminjam & catat `ActivityLog('approve_booking')`.
4. **Alur Tolak (`POST /admin/bookings/{booking}/reject`)**:
   - Validasi `catatan_admin` wajib diisi.
   - Dalam transaksi + `lockForUpdate()`, pastikan status `menunggu`, lalu update status → `ditolak`, simpan `catatan_admin`, `approved_by`, `approved_at`.
   - Kirim `Notification` berisi alasan penolakan ke peminjam & catat `ActivityLog('reject_booking')`.

#### Proses 4: Edit & Pembatalan Peminjaman
1. **Edit oleh User (`GET/PUT /user/bookings/{booking}`)**:
   - Sistem menyinkronkan status dan memeriksa kepemilikan (`booking.user_id === auth.id`) serta `canBeEditedByUser()` (status `menunggu` dan waktu mulai di masa depan).
   - Saat disimpan, seluruh aturan bisnis di `BookingService::validateBusinessRules()` dijalankan ulang dengan mengabaikan ID booking itu sendiri.
   - Data diperbarui dan dicatat di `ActivityLog('update_booking')`.
2. **Pembatalan (`POST /user/bookings/{booking}/cancel` atau `POST /admin/bookings/{booking}/cancel`)**:
   - Untuk User: wajib milik sendiri, status `menunggu`/`disetujui`, dan waktu mulai belum berlangsung (`startDateTime()->isFuture()`).
   - Untuk Admin: boleh membatalkan booking mana pun selama status `menunggu`/`disetujui` dengan catatan opsional.
   - Dalam transaksi + `lockForUpdate()`, status diubah menjadi `dibatalkan`, notifikasi dikirim ke pihak terkait (Admin atau Peminjam), dan log aktivitas dicatat.

#### Proses 5: Blok Jadwal Kuliah & Sinkronisasi Status Otomatis
1. **Blok Jadwal Kuliah oleh Admin (`POST /admin/bookings`)**:
   - Admin memilih akun `JADWAL-IF` (atau akun lain), ruangan, tanggal, jam, peserta, dan mata kuliah.
   - `BookingService::validateBusinessRules(..., isAdminBypass: true)` melewati aturan H-1 dan durasi 4 jam, namun tetap memvalidasi kapasitas, status ruangan, dan cek bentrok.
   - Di dalam transaksi + `lockForUpdate()`, data disimpan langsung berstatus `disetujui` sehingga slot otomatis terkunci dari pengajuan mahasiswa.
2. **Sinkronisasi Otomatis (`BookingService::syncStatuses` / `php artisan simaru:sync-bookings`)**:
   - Setiap 5 menit (via scheduler) maupun saat halaman utama diakses, sistem memindai:
     - Booking `menunggu` yang melewati jam mulai → diubah menjadi `kedaluwarsa` + kirim notifikasi ke peminjam.
     - Booking `disetujui` yang melewati jam selesai → diubah menjadi `selesai`.

---

## 7. Daftar Halaman Antarmuka (Untuk Bab V Implementasi)

### 7.1 Template Blade & Layout Utama
| File | Jenis | Fungsi Utama |
| :--- | :--- | :--- |
| `resources/views/app.blade.php` | Blade Root | Kerangka HTML utama Inertia, pemuat font Instrument Sans, `@routes` (Ziggy), dan `@vite` |
| `resources/views/reports/bookings-pdf.blade.php` | Blade PDF | Template cetak/unduh laporan PDF A4 Landscape (header prodi, ringkasan, rekap ruangan, tabel detail) |
| `resources/js/layouts/DashboardLayout.tsx` | Layout React | Kerangka responsif dengan sidebar navy (`#10253f`) off-canvas mobile, topbar, badge lonceng notifikasi, shortcut profil, dan banner flash message |
| `resources/js/layouts/AdminLayout.tsx` | Layout React | Pembungkus `DashboardLayout` dengan 9 item navigasi khusus Admin |
| `resources/js/layouts/UserLayout.tsx` | Layout React | Pembungkus `DashboardLayout` dengan 7 item navigasi khusus User |

### 7.2 Daftar Lengkap Halaman Frontend (`resources/js/pages`)

| No | Halaman / Path File | Akses | Komponen Kunci | Fungsi Utama |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `auth/login.tsx` | Guest | Split-screen hero Prodi Informatika, form `useForm` (`nrp_nip`, `password`, `remember`), toggle visibility password | Autentikasi masuk menggunakan NRP/NIM/NIP tanpa tautan registrasi |
| 2 | `auth/change-password.tsx` | Auth (Wajib) | Banner peringatan keamanan, form password lama & baru + konfirmasi, tombol logout | Penggantian password wajib saat login pertama / setelah reset Admin |
| 3 | `Profile/Edit.tsx` | Admin, User | Kartu info read-only (`nrp_nip`, `role`, `kategori`), form ubah profil, form ubah password | Pembaruan data profil pribadi dan penggantian password mandiri |
| 4 | `Notifications/Index.tsx` | Admin, User | Daftar notifikasi dengan indikator `BARU`, tombol "Tandai dibaca", "Tandai semua dibaca", link detail booking, paginasi | Pusat informasi perubahan status peminjaman & keamanan akun |
| 5 | `Schedule/Calendar.tsx` | Admin, User | Switcher tampilan Mingguan/Harian, navigasi prev/next/hari ini, filter ruangan & tanggal, legenda warna status, modal detail jadwal | Visualisasi jadwal penggunaan ruangan Prodi Informatika |
| 6 | `Admin/Dashboard.tsx` | Admin | 4 kartu KPI, daftar pengajuan menunggu (dengan tombol Tinjau), peringkat 5 ruangan terpopuler, tabel jadwal hari ini | Ringkasan operasional harian bagi Admin |
| 7 | `Admin/Users/Index.tsx` | Admin | Filter pencarian/role/kategori/status, tabel akun, badge wajib ganti password, modal Reset Password, tombol Nonaktifkan/Aktifkan | Pengelolaan seluruh akun pengguna SIMARU |
| 8 | `Admin/Users/Create.tsx` | Admin | Menggunakan komponen reusable `components/UserForm.tsx` (`mode="create"`) | Pembuatan akun Admin atau User baru (dengan NRP/NIP & kategori) |
| 9 | `Admin/Users/Edit.tsx` | Admin | Menggunakan `components/UserForm.tsx` (`mode="edit"`) | Pembaruan data, kategori, status aktif, atau password akun |
| 10 | `Admin/Rooms/Index.tsx` | Admin | Bar filter pencarian/tipe/status, grid kartu ruangan dengan foto/placeholder, tag fasilitas, tombol Maintenance, Edit, Hapus | Pengelolaan inventaris ruang kelas, lab, dan ruang rapat |
| 11 | `Admin/Rooms/Create.tsx` | Admin | Menggunakan `components/RoomForm.tsx` (`mode="create"`, tag editor fasilitas + live preview foto) | Penambahan data ruangan baru |
| 12 | `Admin/Rooms/Edit.tsx` | Admin | Menggunakan `components/RoomForm.tsx` (`mode="edit"`, ganti/hapus foto) | Pembaruan detail, fasilitas, foto, dan status ruangan |
| 13 | `Admin/Bookings/Index.tsx` | Admin | Tab penghitung status, bar filter lengkap (cari, ruangan, kategori, rentang tanggal), tabel peminjaman, paginasi | Daftar pemantauan dan pintu masuk pemrosesan peminjaman |
| 14 | `Admin/Bookings/Show.tsx` | Admin | Banner deteksi bentrok jadwal, kartu info waktu/peserta/peminjam/dosen PJ, panel konfirmasi Setujui/Tolak/Batalkan dengan catatan admin | Detail peminjaman dan verifikasi persetujuan oleh Admin |
| 15 | `Admin/Bookings/Create.tsx` | Admin | Form pemilih pemilik jadwal (mis. `JADWAL-IF`), ruangan, waktu, peserta, dosen pengampu, keperluan | Penambahan peminjaman langsung Disetujui / blok jadwal kuliah |
| 16 | `Admin/Reports/Index.tsx` | Admin | Filter periode/ruangan/kategori/status, tombol Ekspor PDF & Excel, 6 kartu ringkasan, tabel rekap per ruangan, rekap per kategori, & detail | Analisis dan ekspor laporan penggunaan ruangan |
| 17 | `Admin/ActivityLogs/Index.tsx` | Admin | Filter pencarian/aksi/pengguna, tabel audit trail (waktu, pengguna, badge kode aksi, keterangan, IP), paginasi | Pemantauan jejak aktivitas seluruh pengguna sistem |
| 18 | `User/Dashboard.tsx` | User | Hero selamat datang (badge kategori & NRP/NIP), 4 kartu statistik, daftar peminjaman aktif disetujui, panel notifikasi terbaru, tabel pengajuan terakhir | Ringkasan aktivitas dan akses cepat peminjam |
| 19 | `User/Rooms/Index.tsx` | User | Form pencarian lanjutan (kata kunci, tipe, kapasitas min, datalist fasilitas, tanggal + jam mulai/selesai, checkbox hanya tersedia), kartu ruangan dengan badge slot kosong/terpakai | Pencarian dan pengecekan ketersediaan ruangan secara real-time |
| 20 | `User/Rooms/Show.tsx` | User | Banner foto ruangan, informasi kapasitas/lokasi/deskripsi/fasilitas, tombol Ajukan Peminjaman, daftar jadwal mendatang ruangan tersebut | Detail informasi dan antrean jadwal per ruangan |
| 21 | `User/Bookings/Index.tsx` | User | Filter pencarian & 6 status, daftar kartu riwayat lengkap dengan `catatan_admin`, tombol Edit (bila `can_edit`) dan Batalkan (bila `can_cancel`), paginasi | Pemantauan riwayat dan pengelolaan pengajuan milik sendiri |
| 22 | `User/Bookings/Create.tsx` | User | Banner aturan kebijakan (H-1, jam operasional, maks. 4 jam, kewajiban Dosen PJ), pemilih ruangan dengan ringkasan kapasitas/fasilitas, form pengajuan | Formulir pengajuan peminjaman ruangan baru |
| 23 | `User/Bookings/Edit.tsx` | User | Form pra-isi data booking `menunggu` (ruangan, tanggal, jam, peserta, dosen PJ, keperluan) | Pengubahan detail pengajuan yang masih berstatus `menunggu` |

*(Komponen reusable pendukung: `components/UserForm.tsx`, `components/RoomForm.tsx`, `components/input-error.tsx`, `lib/simaru.ts`, serta primitif UI di `components/ui/*`).*

---

## 8. Skenario Pengujian Fungsional (Blackbox Testing)

Sebanyak **22 skenario pengujian fungsional** (mencakup kasus positif dan negatif sesuai validasi aktual pada kode; 12 di antaranya juga telah terotomatisasi pada `tests/Feature/SimaruAccessTest.php`):

| ID | Modul | Skenario Pengujian | Input / Aksi | Hasil yang Diharapkan | Tipe |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **TC-01** | Autentikasi | Login Admin dengan NRP/NIP valid | `nrp_nip: ADMIN001`, `password: Admin12345` | Login berhasil, sesi di-regenerate, diarahkan ke `/admin/dashboard`, tercatat di `activity_logs` | Positif |
| **TC-02** | Autentikasi | Login gagal dengan password salah & rate limit | Masukkan password salah 1x, lalu ulangi hingga >5x | Percobaan gagal menampilkan error *"NRP/NIM/NIP atau password yang Anda masukkan salah"*; setelah 5x gagal, sistem memblokir dengan pesan *throttle* | Negatif |
| **TC-03** | Autentikasi | Login dengan akun nonaktif | Login memakai akun `is_active = false` | Login ditolak dengan error *"Akun Anda sedang nonaktif. Hubungi administrator SIMARU."* | Negatif |
| **TC-04** | Autentikasi | Wajib ganti password saat login pertama | Login dengan `5025231002` (`must_change_password = true`), coba akses `/user/dashboard`, lalu ganti password | Akses dashboard dicegat & diarahkan ke `/change-password`; setelah ganti password baru yang berbeda, `must_change_password` menjadi `false` dan masuk dashboard | Positif |
| **TC-05** | Autentikasi | Akses halaman registrasi publik | Akses `GET /register` atau `POST /register` | Sistem mengembalikan `404 Not Found` (registrasi mandiri tidak tersedia) | Negatif |
| **TC-06** | RBAC | User biasa mengakses halaman Admin | Login sebagai `role: user`, buka `/admin/dashboard`, `/admin/users`, `/admin/rooms`, `/admin/bookings`, `/admin/reports` | Seluruh endpoint mengembalikan `403 Forbidden` | Negatif |
| **TC-07** | Manajemen User | Admin membuat akun baru & reset password | Buat user `nrp_nip` unik + kategori `mahasiswa`, lalu klik **Reset Password** | Akun tersimpan dengan password ter-hash Bcrypt & `must_change_password = true`; reset mengubah password, menandai `must_change_password = true`, dan mengirim notifikasi | Positif |
| **TC-08** | Manajemen User | Admin menonaktifkan akun biasa vs Admin aktif terakhir | Nonaktifkan akun user biasa; lalu coba nonaktifkan satu-satunya Admin aktif | User biasa berubah menjadi `is_active = false` (data tetap ada di DB); penonaktifan Admin aktif terakhir ditolak dengan error validasi | Positif / Negatif |
| **TC-09** | Manajemen Ruangan | Tambah ruangan dengan upload foto & ubah ke Maintenance | Tambah ruangan dengan foto JPG ≤ 2MB + fasilitas, lalu klik toggle **Maintenance** | Ruangan tersimpan, foto terunggah di `storage/rooms`, status berubah menjadi `maintenance` | Positif |
| **TC-10** | Manajemen Ruangan | Hapus ruangan yang masih memiliki booking aktif | Klik Hapus pada ruangan yang memiliki booking `menunggu`/`disetujui` pada hari ini atau mendatang | Penghapusan ditolak dengan pesan error yang menyarankan ubah status ke `maintenance` | Negatif |
| **TC-11** | Pencarian Ruangan | Filter ketersediaan slot ruangan berdasarkan tanggal & jam | Di `/user/rooms`, isi tanggal & jam yang sudah memiliki booking `disetujui` pada `LAB-RPL` | Kartu `LAB-RPL` menampilkan indikator *"Terpakai di jam tersebut"*, sedangkan ruangan lain menampilkan *"Kosong di jam tersebut"* | Positif |
| **TC-12** | Validasi Booking | Mahasiswa mengajukan peminjaman tanpa Dosen PJ | Login Mahasiswa, submit booking dengan `dosen_pj_id` kosong | Pengajuan ditolak dengan error pada `dosen_pj_id`: *"Mahasiswa dan Organisasi wajib memilih Dosen Penanggung Jawab."* | Negatif |
| **TC-13** | Validasi Booking | Mengajukan peminjaman pada ruangan Maintenance | Pilih ruangan berstatus `maintenance` (mis. `LAB-AI`) dan submit | Pengajuan ditolak dengan error pada `room_id` bahwa ruangan sedang maintenance | Negatif |
| **TC-14** | Validasi Booking | Jumlah peserta melebihi kapasitas ruangan | Pilih ruangan kapasitas 20, isi `jumlah_peserta: 25` | Pengajuan ditolak dengan error pada `jumlah_peserta` bahwa peserta melebihi kapasitas ruangan | Negatif |
| **TC-15** | Validasi Booking | Melanggar batas H-1 dan durasi maksimal 4 jam | Submit booking untuk tanggal hari ini (H-0), dan uji durasi `08:00–14:00` (6 jam) | H-0 ditolak pada `tanggal` (minimal H-1); durasi 6 jam ditolak pada `jam_selesai` (maksimal 4 jam) | Negatif |
| **TC-16** | Validasi Booking | Pengajuan peminjaman valid oleh Mahasiswa | Isi ruangan tersedia, tanggal ≥ H+1, jam `09:00–11:00`, peserta ≤ kapasitas, pilih Dosen PJ aktif | Booking tersimpan dengan status `menunggu`, seluruh Admin aktif menerima notifikasi, user diarahkan ke `/user/bookings` | Positif |
| **TC-17** | Approval & Bentrok | Admin menyetujui booking 1, lalu mencoba menyetujui booking 2 yang bentrok | Booking A (`09:00–11:00`) dan Booking B (`10:00–12:00`) pada ruangan & tanggal sama; setujui A lalu setujui B | Booking A berubah `disetujui` + notifikasi ke peminjam A; persetujuan Booking B ditolak dengan pesan bentrok jadwal dan tetap `menunggu` | Positif / Negatif |
| **TC-18** | Approval | Admin menolak peminjaman tanpa dan dengan catatan | Klik Tolak dengan `catatan_admin` kosong, lalu isi catatan dan submit ulang | Tanpa catatan ditolak validasi wajib; dengan catatan, status berubah `ditolak` dan peminjam menerima notifikasi berisi alasan | Positif / Negatif |
| **TC-19** | Edit & Batal | Edit booking `menunggu` vs booking `disetujui`, serta pembatalan user | User edit booking `menunggu` (berhasil), coba buka edit booking `disetujui` (ditolak), lalu klik Batalkan sebelum waktu mulai | Booking `menunggu` berhasil diperbarui; edit booking `disetujui` di-redirect dengan pesan error; pembatalan mengubah status ke `dibatalkan` + notifikasi ke Admin | Positif / Negatif |
| **TC-20** | Jadwal Kuliah | Admin membuat blok jadwal kuliah langsung Disetujui | Di `/admin/bookings/create`, pilih akun `JADWAL-IF`, ruangan tersedia, isi waktu & mata kuliah | Booking langsung tersimpan dengan status `disetujui` tanpa perlu H-1 dan langsung tampil di Kalender Ruangan | Positif |
| **TC-21** | Otomatisasi Status | Sinkronisasi status `kedaluwarsa` dan `selesai` | Terdapat booking `menunggu` & `disetujui` dengan tanggal kemarin, lalu jalankan `simaru:sync-bookings` atau buka dashboard | Booking `menunggu` berubah `kedaluwarsa` (+ notifikasi ke user), booking `disetujui` berubah `selesai` | Positif |
| **TC-22** | Laporan & Audit | Filter laporan, ekspor PDF/Excel, dan cek Log Aktivitas | Di `/admin/reports`, filter periode lalu klik **Ekspor PDF** dan **Ekspor Excel**; buka `/admin/activity-logs` | File `.pdf` (DomPDF) dan `.xls` (2 worksheet) berhasil diunduh; kedua aksi ekspor tercatat di tabel `activity_logs` | Positif |
