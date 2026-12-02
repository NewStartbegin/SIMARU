<?php

return [
    // Batas minimal pengajuan peminjaman oleh user biasa (H-1 = 1 hari sebelum tanggal pakai)
    'min_lead_days' => (int) env('SIMARU_MIN_LEAD_DAYS', 1),

    // Durasi minimal peminjaman dalam menit
    'min_duration_minutes' => (int) env('SIMARU_MIN_DURATION_MINUTES', 30),

    // Durasi maksimal peminjaman oleh user biasa dalam jam
    'max_duration_hours' => (int) env('SIMARU_MAX_DURATION_HOURS', 4),

    // Jam operasional peminjaman ruangan
    'operating_start' => env('SIMARU_OPERATING_START', '07:00'),
    'operating_end' => env('SIMARU_OPERATING_END', '21:00'),

    // Password default saat admin mereset password (jika tidak diisi khusus)
    'default_reset_password' => env('SIMARU_DEFAULT_RESET_PASSWORD', 'Simaru1234'),
];
