<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Peminjaman Ruangan SIMARU</title>
    <style>
        body { font-family: DejaVu Sans, Arial, sans-serif; font-size: 11px; color: #1e293b; margin: 20px; }
        .header { border-bottom: 2px solid #10253f; padding-bottom: 10px; margin-bottom: 16px; }
        .header h1 { margin: 0; font-size: 16px; color: #10253f; }
        .header p { margin: 3px 0 0; font-size: 11px; color: #475569; }
        .summary { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        .summary td { border: 1px solid #cbd5e1; padding: 6px 10px; background: #f8fafc; }
        .summary strong { display: block; font-size: 14px; color: #10253f; }
        h2 { font-size: 12px; color: #10253f; margin: 14px 0 6px; }
        table.data { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        table.data th { background: #10253f; color: #ffffff; text-align: left; padding: 6px 7px; font-size: 10px; }
        table.data td { border: 1px solid #e2e8f0; padding: 5px 7px; font-size: 10px; vertical-align: top; }
        table.data tr:nth-child(even) td { background: #f8fafc; }
        .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: bold; text-transform: uppercase; }
        .badge-disetujui { background: #dcfce7; color: #166534; }
        .badge-selesai { background: #e0f2fe; color: #075985; }
        .badge-menunggu { background: #fef3c7; color: #92400e; }
        .badge-ditolak { background: #fee2e2; color: #991b1b; }
        .badge-dibatalkan, .badge-kedaluwarsa { background: #f1f5f9; color: #475569; }
        .footer { margin-top: 20px; font-size: 10px; color: #64748b; text-align: right; }
        @media print { .no-print { display: none; } }
    </style>
</head>
<body>
    @if(!empty($printMode))
        <div class="no-print" style="margin-bottom: 14px;">
            <button onclick="window.print()" style="background:#10253f;color:#fff;border:none;padding:8px 16px;border-radius:6px;cursor:pointer;">Cetak / Simpan sebagai PDF</button>
        </div>
    @endif

    <div class="header">
        <h1>SIMARU — Laporan Peminjaman Ruangan Prodi Informatika</h1>
        <p>Periode: <strong>{{ $filters['tanggal_dari'] ?: '-' }}</strong> s/d <strong>{{ $filters['tanggal_sampai'] ?: '-' }}</strong> | Dicetak oleh: {{ $generatedBy }} pada {{ $generatedAt }}</p>
    </div>

    <table class="summary">
        <tr>
            <td>Total Pengajuan<strong>{{ $summary['total'] }}</strong></td>
            <td>Disetujui<strong>{{ $summary['disetujui'] }}</strong></td>
            <td>Selesai<strong>{{ $summary['selesai'] }}</strong></td>
            <td>Menunggu<strong>{{ $summary['menunggu'] }}</strong></td>
            <td>Ditolak<strong>{{ $summary['ditolak'] }}</strong></td>
            <td>Dibatalkan / Kedaluwarsa<strong>{{ $summary['dibatalkan'] + $summary['kedaluwarsa'] }}</strong></td>
        </tr>
    </table>

    <h2>Rekap Per Ruangan</h2>
    <table class="data">
        <thead>
            <tr>
                <th>Kode</th>
                <th>Nama Ruangan</th>
                <th>Tipe</th>
                <th>Total Pengajuan</th>
                <th>Disetujui / Selesai</th>
                <th>Ditolak</th>
            </tr>
        </thead>
        <tbody>
            @forelse($byRoom as $item)
                <tr>
                    <td>{{ $item['kode'] }}</td>
                    <td>{{ $item['nama'] }}</td>
                    <td>{{ ucwords(str_replace('_', ' ', $item['tipe'])) }}</td>
                    <td>{{ $item['total'] }}</td>
                    <td>{{ $item['terlaksana'] }}</td>
                    <td>{{ $item['ditolak'] }}</td>
                </tr>
            @empty
                <tr><td colspan="6" style="text-align:center;">Tidak ada data.</td></tr>
            @endforelse
        </tbody>
    </table>

    <h2>Detail Peminjaman</h2>
    <table class="data">
        <thead>
            <tr>
                <th>No</th>
                <th>Tanggal</th>
                <th>Jam</th>
                <th>Ruangan</th>
                <th>Peminjam (NRP/NIP)</th>
                <th>Kategori</th>
                <th>Dosen PJ</th>
                <th>Peserta</th>
                <th>Keperluan</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
            @forelse($bookings as $index => $booking)
                <tr>
                    <td>{{ $index + 1 }}</td>
                    <td>{{ $booking->tanggal?->format('d/m/Y') }}</td>
                    <td>{{ substr($booking->jam_mulai, 0, 5) }}–{{ substr($booking->jam_selesai, 0, 5) }}</td>
                    <td>{{ $booking->room?->kode }} — {{ $booking->room?->nama }}</td>
                    <td>{{ $booking->user?->name }} ({{ $booking->user?->nrp_nip }})</td>
                    <td>{{ ucfirst($booking->user?->kategori ?? '-') }}</td>
                    <td>{{ $booking->dosenPj?->name ?? '-' }}</td>
                    <td>{{ $booking->jumlah_peserta }}</td>
                    <td>{{ $booking->keperluan }}</td>
                    <td><span class="badge badge-{{ $booking->status }}">{{ ucfirst($booking->status) }}</span></td>
                </tr>
            @empty
                <tr><td colspan="10" style="text-align:center;">Tidak ada data peminjaman pada periode ini.</td></tr>
            @endforelse
        </tbody>
    </table>

    <div class="footer">
        SIMARU Prodi Informatika — Sistem Informasi Peminjaman Ruangan
    </div>
</body>
</html>
