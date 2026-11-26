# SIMARU

SIMARU (Sistem Informasi Manajemen Ruangan) adalah aplikasi Laravel 12 dengan React, TypeScript, Inertia.js, Tailwind CSS, Vite, dan MySQL/MariaDB.

## Persiapan

1. Jalankan MySQL/MariaDB dan pastikan database `simarudb` sudah dibuat.
2. Periksa nilai `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` di file `.env`. Ubah kredensial agar sesuai dengan instalasi lokal.
3. Pasang dependensi:

   ```sh
   composer install
   npm install
   ```

4. Siapkan database:

   ```sh
   php artisan migrate
   ```

5. Buat Admin pertama melalui prompt terminal yang menyembunyikan password:

   ```sh
   php artisan app:create-admin
   ```

   Password harus sedikitnya 10 karakter dan memiliki huruf besar, huruf kecil, serta angka. Command akan meminta konfirmasi sebelum membuat Admin tambahan jika sudah ada Admin aktif.

## Menjalankan aplikasi

Buka dua terminal dari folder root proyek:

```sh
php artisan serve
```

```sh
npm run dev
```

Buka [http://127.0.0.1:8000](http://127.0.0.1:8000). Untuk membuat aset produksi, jalankan `npm run build`.

Registrasi publik dinonaktifkan. Admin yang sudah login dapat membuat dan mengelola akun melalui menu **Manajemen Pengguna**.
